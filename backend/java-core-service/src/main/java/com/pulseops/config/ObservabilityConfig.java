package com.pulseops.config;

import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.tracing.Tracer;
import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.trace.Span;
import io.opentelemetry.api.trace.SpanKind;
import io.opentelemetry.api.trace.Tracer as OtelTracer;
import io.opentelemetry.sdk.OpenTelemetrySdk;
import io.opentelemetry.sdk.trace.SdkTracerProvider;
import io.opentelemetry.exporter.otlp.trace.OtlpGrpcSpanExporter;
import io.opentelemetry.sdk.trace.export.BatchSpanProcessor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.HandlerInterceptor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.UUID;

/**
 * OpenTelemetry and Observability configuration for PulseOps Core Service.
 * 
 * Configures:
 * - OpenTelemetry tracing with OTLP exporter
 * - Trace context propagation (W3C TraceContext)
 * - Custom metrics via Micrometer
 * - Request interceptor for request tracing
 */
@Configuration
public class ObservabilityConfig {

    @Value("${otel.exporter.otlp.endpoint:http://otel-collector:4317}")
    private String otlpEndpoint;

    @Value("${spring.application.name:java-core-service}")
    private String serviceName;

    /**
     * Configure OpenTelemetry SDK with OTLP exporter.
     */
    @Bean
    public OpenTelemetry openTelemetry() {
        OtlpGrpcSpanExporter spanExporter = OtlpGrpcSpanExporter.builder()
                .setEndpoint(otlpEndpoint)
                .build();

        SdkTracerProvider tracerProvider = SdkTracerProvider.builder()
                .addSpanProcessor(BatchSpanProcessor.builder(spanExporter).build())
                .build();

        return OpenTelemetrySdk.builder()
                .setTracerProvider(tracerProvider)
                .buildAndClose();
    }

    /**
     * Configure OTel tracer bean.
     */
    @Bean
    public OtelTracer tracer(OpenTelemetry openTelemetry) {
        return openTelemetry.getTracer(serviceName, "1.0.0");
    }

    /**
     * Register HTTP request interceptor for tracing.
     */
    @Bean
    public WebMvcConfigurer traceWebMvcConfigurer(OtelTracer tracer, MeterRegistry meterRegistry) {
        return new WebMvcConfigurer() {
            @Override
            public void addInterceptors(InterceptorRegistry registry) {
                registry.addInterceptor(new TraceInterceptor(tracer, meterRegistry, serviceName));
            }
        };
    }

    /**
     * HTTP Request interceptor that traces and meters requests.
     */
    public static class TraceInterceptor implements HandlerInterceptor {
        private final OtelTracer tracer;
        private final MeterRegistry meterRegistry;
        private final String serviceName;

        public TraceInterceptor(OtelTracer tracer, MeterRegistry meterRegistry, String serviceName) {
            this.tracer = tracer;
            this.meterRegistry = meterRegistry;
            this.serviceName = serviceName;
        }

        @Override
        public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
            // Extract or create trace ID
            String traceId = request.getHeader("traceparent");
            if (traceId == null) {
                traceId = String.format("00-%s-0000000000000000-01", UUID.randomUUID().toString().replace("-", ""));
            }

            // Extract correlation ID or create one
            String correlationId = request.getHeader("X-Correlation-ID");
            if (correlationId == null) {
                correlationId = UUID.randomUUID().toString();
            }

            // Store in request attributes for use in handlers
            request.setAttribute("traceId", traceId);
            request.setAttribute("correlationId", correlationId);

            // Start span
            Span span = tracer.spanBuilder(request.getMethod() + " " + request.getRequestURI())
                    .setSpanKind(SpanKind.SERVER)
                    .setAttribute("http.method", request.getMethod())
                    .setAttribute("http.url", request.getRequestURI())
                    .setAttribute("http.scheme", request.getScheme())
                    .setAttribute("trace.id", traceId)
                    .setAttribute("correlation.id", correlationId)
                    .startSpan();

            request.setAttribute("otelSpan", span);
            request.setAttribute("startTime", System.currentTimeMillis());

            return true;
        }

        @Override
        public void afterCompletion(HttpServletRequest request, HttpServletResponse response, 
                                   Object handler, Exception ex) {
            Span span = (Span) request.getAttribute("otelSpan");
            Long startTime = (Long) request.getAttribute("startTime");

            if (span != null) {
                span.setAttribute("http.status_code", response.getStatus());
                
                if (ex != null) {
                    span.recordException(ex);
                    span.setAttribute("error", true);
                }
                
                span.end();
            }

            // Record metrics
            if (startTime != null) {
                long duration = System.currentTimeMillis() - startTime;
                String method = request.getMethod();
                String uri = request.getRequestURI();
                int status = response.getStatus();

                meterRegistry.timer("http.request.duration", 
                    "method", method,
                    "uri", uri,
                    "status", String.valueOf(status))
                    .record(duration, java.util.concurrent.TimeUnit.MILLISECONDS);

                meterRegistry.counter("http.requests.total",
                    "method", method,
                    "uri", uri,
                    "status", String.valueOf(status))
                    .increment();
            }
        }
    }
}
