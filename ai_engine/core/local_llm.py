"""
Local LLM Implementation using HuggingFace Transformers
No external API calls - runs completely offline
"""
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM, pipeline
from typing import Optional, Dict, Any
import logging

from core.config import settings

logger = logging.getLogger(__name__)


class LocalLLM:
    """Local LLM using open-source models from HuggingFace"""
    
    def __init__(self):
        """Initialize local LLM"""
        self.model_name = settings.LOCAL_LLM_MODEL
        self.device = "cuda" if settings.USE_GPU and torch.cuda.is_available() else "cpu"
        self.model = None
        self.tokenizer = None
        self.pipeline = None
        
        logger.info(f"Initializing Local LLM: {self.model_name}")
        logger.info(f"Device: {self.device}")
        
        self._load_model()
    
    def _load_model(self):
        """Load model and tokenizer"""
        try:
            # Load tokenizer
            self.tokenizer = AutoTokenizer.from_pretrained(
                self.model_name,
                trust_remote_code=True
            )
            
            # Load model
            self.model = AutoModelForCausalLM.from_pretrained(
                self.model_name,
                torch_dtype=torch.float16 if self.device == "cuda" else torch.float32,
                device_map="auto" if self.device == "cuda" else None,
                trust_remote_code=True,
                low_cpu_mem_usage=True
            )
            
            if self.device == "cpu":
                self.model = self.model.to(self.device)
            
            # Create pipeline
            self.pipeline = pipeline(
                "text-generation",
                model=self.model,
                tokenizer=self.tokenizer,
                device=0 if self.device == "cuda" else -1
            )
            
            logger.info(f"✅ Local LLM loaded successfully on {self.device}")
        
        except Exception as e:
            logger.error(f"Error loading local LLM: {e}")
            raise
    
    def generate(
        self,
        prompt: str,
        max_tokens: Optional[int] = None,
        temperature: Optional[float] = None,
        **kwargs
    ) -> str:
        """
        Generate text using local LLM
        
        Args:
            prompt: Input prompt
            max_tokens: Maximum tokens to generate
            temperature: Sampling temperature
        
        Returns:
            Generated text
        """
        try:
            max_tokens = max_tokens or settings.LLM_MAX_TOKENS
            temperature = temperature or settings.LLM_TEMPERATURE
            
            # Generate
            outputs = self.pipeline(
                prompt,
                max_new_tokens=max_tokens,
                temperature=temperature,
                do_sample=True,
                top_p=0.95,
                top_k=50,
                repetition_penalty=1.1,
                **kwargs
            )
            
            # Extract generated text
            generated_text = outputs[0]['generated_text']
            
            # Remove the prompt from output
            if generated_text.startswith(prompt):
                generated_text = generated_text[len(prompt):].strip()
            
            return generated_text
        
        except Exception as e:
            logger.error(f"Error generating text: {e}")
            return f"Error: {str(e)}"
    
    async def ainvoke(self, messages: list) -> Dict[str, Any]:
        """
        Async invoke for LangChain compatibility
        
        Args:
            messages: List of message objects
        
        Returns:
            Response object with content
        """
        # Convert messages to prompt
        prompt = self._messages_to_prompt(messages)
        
        # Generate response
        response_text = self.generate(prompt)
        
        # Return in LangChain format
        return type('Response', (), {'content': response_text})()
    
    def _messages_to_prompt(self, messages: list) -> str:
        """Convert LangChain messages to prompt string"""
        prompt_parts = []
        
        for msg in messages:
            role = msg.__class__.__name__.replace('Message', '').lower()
            content = msg.content
            
            if role == "system":
                prompt_parts.append(f"System: {content}\n")
            elif role == "human":
                prompt_parts.append(f"User: {content}\n")
            elif role == "ai":
                prompt_parts.append(f"Assistant: {content}\n")
        
        prompt_parts.append("Assistant: ")
        return "\n".join(prompt_parts)


# Singleton instance
_local_llm_instance = None


def get_local_llm() -> LocalLLM:
    """Get or create local LLM instance"""
    global _local_llm_instance
    
    if _local_llm_instance is None:
        _local_llm_instance = LocalLLM()
    
    return _local_llm_instance
