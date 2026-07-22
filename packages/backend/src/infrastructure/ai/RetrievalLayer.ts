import mongoose from 'mongoose';
import FileNode from '../db/models/FileNode';

export interface SearchResult {
  fileId: string;
  path: string;
  score: number;
  snippet: string;
}

export interface IRetrievalProvider {
  indexFile(projectId: string, fileId: string, content: string): Promise<void>;
  search(projectId: string, query: string, limit?: number): Promise<SearchResult[]>;
}

export class AIRetrievalLayer implements IRetrievalProvider {
  /**
   * Index file. Pluggable placeholder for when embedding vectors need to be upserted to a Vector Database.
   */
  async indexFile(projectId: string, fileId: string, content: string): Promise<void> {
    // Under a Vector DB setup, we would generate a Gemini Text Embedding:
    // const embedding = await ai.models.embedContent({ model: 'text-embedding-004', contents: content })
    // Then upsert to pgvector / Qdrant.
    // For local fallback, MongoDB text indexing or query scanning handles search.
    console.log(`[Retrieval Layer] File indexed: ${fileId} in project ${projectId}`);
  }

  /**
   * Search workspace files. Leverages regex scoring and string distance fallback.
   */
  async search(projectId: string, query: string, limit: number = 5): Promise<SearchResult[]> {
    try {
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escapedQuery, 'i');

      // Find files containing query term or matching in name
      const matches = await FileNode.find({
        projectId: new mongoose.Types.ObjectId(projectId),
        type: 'file',
        $or: [
          { content: regex },
          { name: regex }
        ]
      }).limit(20); // Get up to 20 potential hits, and rank them

      const results: SearchResult[] = matches.map((file) => {
        const content = file.content || '';
        let score = 0;
        let snippet = '';

        // Scoring rules (simple tf-idf approximation)
        if (file.name.toLowerCase().includes(query.toLowerCase())) {
          score += 10;
        }

        // Count occurrences of query in content
        const occurrences = (content.match(regex) || []).length;
        score += occurrences * 2;

        // Extract a code snippet around the first occurrence of query
        const index = content.toLowerCase().indexOf(query.toLowerCase());
        if (index !== -1) {
          const start = Math.max(0, index - 80);
          const end = Math.min(content.length, index + query.length + 80);
          snippet = content.substring(start, end).trim();
          
          if (start > 0) snippet = '...' + snippet;
          if (end < content.length) snippet = snippet + '...';
        } else {
          snippet = content.substring(0, 160).trim();
        }

        return {
          fileId: file._id.toString(),
          path: file.path,
          score,
          snippet
        };
      });

      // Sort by score descending and limit results
      return results.sort((a, b) => b.score - a.score).slice(0, limit);
    } catch (err) {
      console.error('Failed to run retrieval layer search:', err);
      return [];
    }
  }
}

export default AIRetrievalLayer;
