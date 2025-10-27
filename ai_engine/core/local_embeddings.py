"""
Local Embeddings using Sentence Transformers
No external API calls - runs completely offline
"""
from sentence_transformers import SentenceTransformer
from typing import List
import logging
import numpy as np

from core.config import settings

logger = logging.getLogger(__name__)


class LocalEmbeddings:
    """Local embeddings using sentence-transformers"""
    
    def __init__(self):
        """Initialize local embeddings model"""
        self.model_name = settings.LOCAL_EMBEDDING_MODEL
        self.model = None
        
        logger.info(f"Initializing Local Embeddings: {self.model_name}")
        self._load_model()
    
    def _load_model(self):
        """Load embeddings model"""
        try:
            self.model = SentenceTransformer(self.model_name)
            logger.info(f"✅ Local embeddings model loaded successfully")
        except Exception as e:
            logger.error(f"Error loading embeddings model: {e}")
            raise
    
    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        """
        Embed a list of documents
        
        Args:
            texts: List of text documents
        
        Returns:
            List of embedding vectors
        """
        try:
            embeddings = self.model.encode(
                texts,
                show_progress_bar=False,
                convert_to_numpy=True
            )
            return embeddings.tolist()
        except Exception as e:
            logger.error(f"Error embedding documents: {e}")
            return []
    
    def embed_query(self, text: str) -> List[float]:
        """
        Embed a single query
        
        Args:
            text: Query text
        
        Returns:
            Embedding vector
        """
        try:
            embedding = self.model.encode(
                text,
                show_progress_bar=False,
                convert_to_numpy=True
            )
            return embedding.tolist()
        except Exception as e:
            logger.error(f"Error embedding query: {e}")
            return []
    
    def similarity(self, embedding1: List[float], embedding2: List[float]) -> float:
        """
        Calculate cosine similarity between two embeddings
        
        Args:
            embedding1: First embedding vector
            embedding2: Second embedding vector
        
        Returns:
            Similarity score (0-1)
        """
        try:
            vec1 = np.array(embedding1)
            vec2 = np.array(embedding2)
            
            # Cosine similarity
            similarity = np.dot(vec1, vec2) / (np.linalg.norm(vec1) * np.linalg.norm(vec2))
            return float(similarity)
        except Exception as e:
            logger.error(f"Error calculating similarity: {e}")
            return 0.0


# Singleton instance
_local_embeddings_instance = None


def get_local_embeddings() -> LocalEmbeddings:
    """Get or create local embeddings instance"""
    global _local_embeddings_instance
    
    if _local_embeddings_instance is None:
        _local_embeddings_instance = LocalEmbeddings()
    
    return _local_embeddings_instance
