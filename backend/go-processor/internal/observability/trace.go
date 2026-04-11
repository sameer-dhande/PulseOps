package observability

import (
	"context"
	"fmt"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/codes"
	"go.opentelemetry.io/otel/sdk/resource"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
	semconv "go.opentelemetry.io/otel/semconv/v1.20.0"
	"go.opentelemetry.io/otel/trace"
)

// TracerProvider holds the OpenTelemetry tracer provider
type TracerProvider struct {
	provider *sdktrace.TracerProvider
	tracer   trace.Tracer
}

// NewTracerProvider creates a new tracer provider with the given service name
func NewTracerProvider(serviceName string) (*TracerProvider, error) {
	r, err := resource.New(context.Background(),
		resource.WithAttributes(
			semconv.ServiceName(serviceName),
		),
	)
	if err != nil {
		return nil, fmt.Errorf("failed to create resource: %w", err)
	}

	provider := sdktrace.NewTracerProvider(
		sdktrace.WithResource(r),
	)

	otel.SetTracerProvider(provider)

	tp := &TracerProvider{
		provider: provider,
		tracer:   provider.Tracer("github.com/pulseops/processor"),
	}

	return tp, nil
}

// StartSpan starts a new span with the given context and name
func (tp *TracerProvider) StartSpan(ctx context.Context, spanName string, opts ...trace.SpanStartOption) (context.Context, trace.Span) {
	return tp.tracer.Start(ctx, spanName, opts...)
}

// EndSpan ends the given span with optional error handling
func (tp *TracerProvider) EndSpan(span trace.Span, err error) {
	if err != nil {
		span.RecordError(err)
		span.SetStatus(codes.Error, err.Error())
	} else {
		span.SetStatus(codes.Ok, "")
	}
	span.End()
}

// AddEvent records an event on the given span
func (tp *TracerProvider) AddEvent(span trace.Span, name string, attrs ...attribute.KeyValue) {
	span.AddEvent(name, trace.WithAttributes(attrs...))
}

// SetAttribute sets an attribute on the given span
func (tp *TracerProvider) SetAttribute(span trace.Span, key string, value interface{}) {
	span.SetAttributes(attribute.String(key, fmt.Sprintf("%v", value)))
}

// Shutdown gracefully shuts down the tracer provider
func (tp *TracerProvider) Shutdown(ctx context.Context) error {
	return tp.provider.Shutdown(ctx)
}

// GetTracer returns the tracer instance
func (tp *TracerProvider) GetTracer() trace.Tracer {
	return tp.tracer
}
