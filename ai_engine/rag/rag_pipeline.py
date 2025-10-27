"""
RAG (Retrieval-Augmented Generation) Pipeline - LOCAL MODELS ONLY
Handles document ingestion, embedding, and retrieval using local models
"""
from typing import List, Dict, Any
import logging
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain.schema import Document

from core.config import settings
from core.local_embeddings import get_local_embeddings

logger = logging.getLogger(__name__)


class RAGPipeline:
    """RAG pipeline for document processing and retrieval"""
    
    def __init__(self):
        """Initialize RAG pipeline with local embeddings"""
        # Initialize local embeddings
        self.embeddings = get_local_embeddings()
        
        # Initialize text splitter
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=512,
            chunk_overlap=50,
            length_function=len
        )
        
        # Initialize vector store
        self.vector_store = None
        self._init_vector_store()
    
    def _init_vector_store(self):
        """Initialize FAISS vector store (local, no external dependencies)"""
        try:
            # Use FAISS for local vector storage
            self.vector_store = FAISS.from_documents(
                [],
                self.embeddings
            )
            logger.info("✅ FAISS vector store initialized (local)")
        except Exception as e:
            logger.error(f"Failed to initialize FAISS: {e}")
            raise
    
    async def ingest_documents(
        self,
        org_id: str,
        documents: List[Dict[str, Any]]
    ) -> Dict[str, int]:
        """
        Ingest documents into vector database
        
        Args:
            org_id: Organization ID for multi-tenant isolation
            documents: List of documents with 'content' and 'metadata'
        
        Returns:
            Dictionary with count of processed documents and embeddings
        """
        try:
            # Convert to LangChain documents
            langchain_docs = []
            for doc in documents:
                content = doc.get("content", "")
                metadata = doc.get("metadata", {})
                metadata["org_id"] = org_id  # Add org_id for isolation
                
                langchain_docs.append(Document(
                    page_content=content,
                    metadata=metadata
                ))
            
            # Split documents into chunks
            chunks = self.text_splitter.split_documents(langchain_docs)
            
            # Add to vector store
            self.vector_store.add_documents(chunks)
            
            logger.info(f"✅ Ingested {len(documents)} documents, created {len(chunks)} chunks")
            
            return {
                "count": len(documents),
                "embeddings": len(chunks)
            }
        
        except Exception as e:
            logger.error(f"Error ingesting documents: {e}")
            raise
    
    async def retrieve(
        self,
        query: str,
        org_id: str,
        k: int = 5
    ) -> List[Document]:
        """
        Retrieve relevant documents for a query
        
        Args:
            query: Search query
            org_id: Organization ID for filtering
            k: Number of documents to retrieve
        
        Returns:
            List of relevant documents
        """
        try:
            # Search with org_id filter for multi-tenant isolation
            results = self.vector_store.similarity_search(
                query,
                k=k,
                filter={"org_id": org_id}
            )
            
            logger.info(f"Retrieved {len(results)} documents for query: {query[:50]}...")
            return results
        
        except Exception as e:
            logger.error(f"Error retrieving documents: {e}")
            return []
    
    async def retrieve_with_scores(
        self,
        query: str,
        org_id: str,
        k: int = 5
    ) -> List[tuple[Document, float]]:
        """
        Retrieve relevant documents with similarity scores
        
        Args:
            query: Search query
            org_id: Organization ID for filtering
            k: Number of documents to retrieve
        
        Returns:
            List of tuples (document, score)
        """
        try:
            results = self.vector_store.similarity_search_with_score(
                query,
                k=k,
                filter={"org_id": org_id}
            )
            
            logger.info(f"Retrieved {len(results)} documents with scores")
            return results
        
        except Exception as e:
            logger.error(f"Error retrieving documents with scores: {e}")
            return []
