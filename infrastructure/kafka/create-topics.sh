#!/bin/bash
# Kafka Topic Creation Script for PulseOps
# Run this after Kafka container is ready

KAFKA_BROKER="kafka:9092"
TOPIC_RETENTION_MS="604800000"  # 7 days
TOPIC_PARTITIONS=3
TOPIC_REPLICATION=1

# Wait for Kafka to be ready
echo "Waiting for Kafka to be ready..."
for i in {1..30}; do
  if kafka-broker-api-versions.sh --bootstrap-server $KAFKA_BROKER >/dev/null 2>&1; then
    echo "✓ Kafka is ready"
    break
  fi
  echo "  Attempt $i/30: Kafka not ready yet..."
  sleep 2
done

echo ""
echo "Creating Kafka topics..."
echo ""

# Topic: api-logs
echo "[1/3] Creating topic: api-logs"
kafka-topics.sh --create \
  --bootstrap-server $KAFKA_BROKER \
  --topic api-logs \
  --partitions $TOPIC_PARTITIONS \
  --replication-factor $TOPIC_REPLICATION \
  --config retention.ms=$TOPIC_RETENTION_MS \
  --if-not-exists

# Topic: service-metrics
echo "[2/3] Creating topic: service-metrics"
kafka-topics.sh --create \
  --bootstrap-server $KAFKA_BROKER \
  --topic service-metrics \
  --partitions $TOPIC_PARTITIONS \
  --replication-factor $TOPIC_REPLICATION \
  --config retention.ms=$TOPIC_RETENTION_MS \
  --if-not-exists

# Topic: trace-events
echo "[3/3] Creating topic: trace-events"
kafka-topics.sh --create \
  --bootstrap-server $KAFKA_BROKER \
  --topic trace-events \
  --partitions $TOPIC_PARTITIONS \
  --replication-factor $TOPIC_REPLICATION \
  --config retention.ms=$TOPIC_RETENTION_MS \
  --if-not-exists

echo ""
echo "✓ All topics created"
echo ""

# List topics
echo "Topics created:"
kafka-topics.sh --list --bootstrap-server $KAFKA_BROKER

echo ""
echo "Done! Kafka is ready for PulseOps"
