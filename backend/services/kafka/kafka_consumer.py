"""
Kafka Consumer for data ingestion
Consumes events from Kafka topics and processes them
"""
from confluent_kafka import Consumer, KafkaError
import json
import logging
import asyncio
from typing import Callable, Dict, Any
from core.config import settings

logger = logging.getLogger(__name__)


class KafkaConsumerService:
    """Kafka consumer for processing events"""
    
    def __init__(self, group_id: str = "agentcore-backend"):
        """Initialize Kafka consumer"""
        self.consumer = Consumer({
            'bootstrap.servers': settings.KAFKA_BOOTSTRAP_SERVERS,
            'group.id': group_id,
            'auto.offset.reset': 'earliest',
            'enable.auto.commit': True
        })
        self.handlers: Dict[str, Callable] = {}
        logger.info(f"✅ Kafka consumer initialized (group: {group_id})")
    
    def register_handler(self, event_type: str, handler: Callable):
        """
        Register event handler
        
        Args:
            event_type: Type of event to handle
            handler: Async function to process event
        """
        self.handlers[event_type] = handler
        logger.info(f"Registered handler for event type: {event_type}")
    
    def subscribe(self, topics: list):
        """Subscribe to Kafka topics"""
        self.consumer.subscribe(topics)
        logger.info(f"Subscribed to topics: {topics}")
    
    async def start_consuming(self):
        """Start consuming messages"""
        logger.info("🚀 Starting Kafka consumer...")
        
        try:
            while True:
                msg = self.consumer.poll(1.0)
                
                if msg is None:
                    await asyncio.sleep(0.1)
                    continue
                
                if msg.error():
                    if msg.error().code() == KafkaError._PARTITION_EOF:
                        continue
                    else:
                        logger.error(f"Consumer error: {msg.error()}")
                        continue
                
                # Process message
                await self._process_message(msg)
        
        except KeyboardInterrupt:
            logger.info("Consumer interrupted")
        finally:
            self.consumer.close()
            logger.info("Consumer closed")
    
    async def _process_message(self, msg):
        """Process incoming message"""
        try:
            # Decode message
            event = json.loads(msg.value().decode('utf-8'))
            event_type = event.get('event_type')
            data = event.get('data')
            
            logger.info(f"📥 Received event: {event_type} from {msg.topic()}")
            
            # Find and execute handler
            handler = self.handlers.get(event_type)
            if handler:
                await handler(data)
            else:
                logger.warning(f"No handler for event type: {event_type}")
        
        except Exception as e:
            logger.error(f"Error processing message: {e}")


# Event handlers
async def handle_client_event(data: Dict[str, Any]):
    """Handle client-related events"""
    logger.info(f"Processing client event: {data.get('action')}")
    # TODO: Update database, trigger AI analysis, etc.


async def handle_sla_event(data: Dict[str, Any]):
    """Handle SLA-related events"""
    logger.info(f"Processing SLA event: {data.get('violation_type')}")
    # TODO: Check compliance, send alerts, etc.


async def handle_cost_event(data: Dict[str, Any]):
    """Handle cost-related events"""
    logger.info(f"Processing cost event: {data.get('category')}")
    # TODO: Update budget tracking, analyze spending, etc.


async def handle_sales_event(data: Dict[str, Any]):
    """Handle sales-related events"""
    logger.info(f"Processing sales event: {data.get('opportunity_type')}")
    # TODO: Update pipeline, trigger AI recommendations, etc.


# Initialize consumer and register handlers
def init_kafka_consumer():
    """Initialize Kafka consumer with handlers"""
    consumer = KafkaConsumerService()
    
    # Register handlers
    consumer.register_handler("client.created", handle_client_event)
    consumer.register_handler("client.updated", handle_client_event)
    consumer.register_handler("sla.violation", handle_sla_event)
    consumer.register_handler("cost.recorded", handle_cost_event)
    consumer.register_handler("sales.opportunity", handle_sales_event)
    
    # Subscribe to topics
    consumer.subscribe([
        f"{settings.KAFKA_TOPIC_PREFIX}.client.events",
        f"{settings.KAFKA_TOPIC_PREFIX}.sla.events",
        f"{settings.KAFKA_TOPIC_PREFIX}.cost.events",
        f"{settings.KAFKA_TOPIC_PREFIX}.sales.events"
    ])
    
    return consumer
