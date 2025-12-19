"""
Embeddings module for RAG (Retrieval Augmented Generation) functionality.
This module handles document indexing and similarity search.
"""

from .models import Document


def search_index(query: str, k: int = 4):
    """
    Search for similar documents based on query.
    
    Args:
        query: The search query text
        k: Number of results to return
    
    Returns:
        List of document IDs that match the query
    """
    # Simple keyword-based search implementation
    # In production, this would use vector embeddings and similarity search
    query_lower = query.lower()
    
    # Get all documents
    all_docs = Document.objects.all()
    
    # Simple keyword matching
    matching_docs = []
    for doc in all_docs:
        # Check if query keywords appear in title or content
        if (query_lower in doc.title.lower() or 
            query_lower in doc.content.lower() or
            any(word in doc.content.lower() for word in query_lower.split() if len(word) > 3)):
            matching_docs.append(doc.id)
    
    # Return top k matches
    return matching_docs[:k] if matching_docs else []


def rebuild_index_from_db():
    """
    Rebuild the search index from database documents.
    In a production system, this would regenerate embeddings for all documents.
    """
    # For now, this is a no-op since we're using simple keyword search
    # In production, you would:
    # 1. Get all documents from DB
    # 2. Generate embeddings for each document
    # 3. Store embeddings in a vector database (e.g., Pinecone, Weaviate, or FAISS)
    pass

