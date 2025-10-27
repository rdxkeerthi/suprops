"""
Kafka Producer for data ingestion
Publishes events to Kafka topics
"""
from confluent_kafka import Producer
import json
import logging
from typing import Dict, Any
from core.config import settings

logger = logging.getLogger(__name__)


class KafkaProducerService:
    """Kafka producer for publishing events"""
    
    def __init__(self):
        """Initialize Kafka producer"""
        self.producer = Producer({
            'bootstrap.servers': settings.KAFKA_BOOTSTRAP_SERVERS,
            'client.id': 'agentcore-backend'
        })
        logger.info("✅ Kafka producer initialized")
    
    def publish_event(
        self,
        topic: str,
        event_type: str,
        data: Dict[str, Any],
        key: str = None
    ):
        """
        Publish event to Kafka topic
        
        Args:
            topic: Kafka topic name
            event_type: Type of event
            data: Event data
            key: Optional partition key
        """
        try:
            event = {
                "event_type": event_type,
                "data": data,
                "timestamp": data.get("timestamp")
            }
            
            self.producer.produce(
                topic=topic,
                key=key.encode('utf-8') if key else None,
                value=json.dumps(event).encode('utf-8'),
                callback=self._delivery_callback
            )
            
            self.producer.poll(0)
            logger.info(f"📤 Published event to {topic}: {event_type}")
        
        except Exception as e:
            logger.error(f"Error publishing to Kafka: {e}")
            raise
    
    def _delivery_callback(self, err, msg):
        """Callback for message delivery"""
        if err:
            logger.error(f"Message delivery failed: {err}")
        else:
            logger.debug(f"Message delivered to {msg.topic()} [{msg.partition()}]")
    
    def flush(self):
        """Flush pending messages"""
        self.producer.flush()


# Singleton instance
kafka_producer = KafkaProducerService()
