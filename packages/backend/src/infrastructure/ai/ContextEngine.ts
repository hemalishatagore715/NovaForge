import path from 'path';
import FileNode from '../db/models/FileNode';

export interface Diagnostic {
  severity: string;
  message: string;
  line: number;
}

export interface ContextRequest {
  projectId: string;
  activeFilePath: string;
  activeFileContent: string;
  cursorOffset?: number;
  diagnostics?: Diagnostic[];
  openTabs?: string[];
}

export interface StructuredContext {
  activeFile: {
    path: string;
    content: string;
    cursorOffset?: number;
  };
  diagnostics: Diagnostic[];
  importedFiles: Array<{ path: string; content: string }>;
  openTabs: string[];
  projectStructure: string[];
}

export class ContextEngine {
  /**
   * Parse relative imports from active file content to identify referenced project files
   */
  private static parseImports(fileContent: string): string[] {
    const importRegex = /(?:import|from|require)\s*\(?\s*['"](\.[^'"]+)['"]/g;
    const paths: string[] = [];
    let match;

    while ((match = importRegex.exec(fileContent)) !== null) {
      if (match[1]) {
        paths.push(match[1]);
      }
    }

    return Array.from(new Set(paths));
  }

  /**
   * Resolves a relative path (e.g., "./utils") against the active file's directory
   */
  private static resolveRelativePath(activePath: string, relativeImport: string): string {
    const activeDir = path.dirname(activePath);
    let resolved = path.posix.join(activeDir, relativeImport);
    
    // Normalize path separators to POSIX standard style
    resolved = resolved.replace(/\\/g, '/');
    
    // Auto-append common extensions if missing
    if (!path.extname(resolved)) {
      // In a real runner we could query for files matching utils.js/ts etc.
      // We will keep it base, and check matches in DB
    }
    return resolved;
  }

  /**
   * Aggregates project context, resolve relative imports, and compile structural references.
   */
  public static async gatherContext(req: ContextRequest): Promise<StructuredContext> {
    const { projectId, activeFilePath, activeFileContent, cursorOffset, diagnostics = [], openTabs = [] } = req;
    
    const structured: StructuredContext = {
      activeFile: {
        path: activeFilePath,
        content: activeFileContent,
        cursorOffset
      },
      diagnostics,
      importedFiles: [],
      openTabs,
      projectStructure: []
    };

    try {
      // 1. Gather all file paths in project to construct directory structure context
      const fileNodes = await FileNode.find({ projectId }).select('path type name').limit(100);
      structured.projectStructure = fileNodes.map(f => `[${f.type.toUpperCase()}] ${f.path}`);

      // 2. Parse imports from the active file
      const relativeImports = this.parseImports(activeFileContent);
      
      for (const relImport of relativeImports) {
        const resolvedPath = this.resolveRelativePath(activeFilePath, relImport);
        
        // Find matching file in database (matching exact path or with js/ts/jsx/tsx extensions)
        const possiblePaths = [
          resolvedPath,
          `${resolvedPath}.ts`,
          `${resolvedPath}.tsx`,
          `${resolvedPath}.js`,
          `${resolvedPath}.jsx`,
          `${resolvedPath}/index.js`,
          `${resolvedPath}/index.ts`
        ];

        const importedNode = await FileNode.findOne({
          projectId,
          path: { $in: possiblePaths },
          type: 'file'
        });

        if (importedNode && importedNode.content) {
          structured.importedFiles.push({
            path: importedNode.path,
            content: importedNode.content
          });
        }
      }
    } catch (err) {
      console.error('Failed to aggregate context inside ContextEngine:', err);
    }

    return structured;
  }

  /**
   * Formats structured context into a clean, concise prompt representation while enforcing maximum token constraints
   */
  public static formatPrompt(context: StructuredContext, maxTokens: number = 8000): string {
    let result = '';

    // Add active file context first (highest priority)
    result += `=== ACTIVE FILE ===\nPath: ${context.activeFile.path}\n`;
    if (context.activeFile.cursorOffset !== undefined) {
      result += `Cursor Offset: ${context.activeFile.cursorOffset}\n`;
    }
    result += `\`\`\`\n${context.activeFile.content}\n\`\`\`\n\n`;

    // Add diagnostics next
    if (context.diagnostics.length > 0) {
      result += `=== DIAGNOSTICS & ERRORS ===\n`;
      context.diagnostics.forEach(d => {
        result += `[${d.severity.toUpperCase()}] Line ${d.line}: ${d.message}\n`;
      });
      result += `\n`;
    }

    // Add open tabs listing
    if (context.openTabs.length > 0) {
      result += `=== OPEN WORKSPACE TABS ===\n`;
      result += context.openTabs.join(', ') + '\n\n';
    }

    // Add imported files contents
    if (context.importedFiles.length > 0) {
      result += `=== IMPORTED DEPENDENCY FILES ===\n`;
      context.importedFiles.forEach(file => {
        result += `Path: ${file.path}\n\`\`\`\n${file.content}\n\`\`\`\n\n`;
      });
    }

    // Add project outline structure (capped to keep concise)
    if (context.projectStructure.length > 0) {
      result += `=== PROJECT FILES TREE ===\n`;
      result += context.projectStructure.slice(0, 50).join('\n') + '\n';
      if (context.projectStructure.length > 50) {
        result += `... and ${context.projectStructure.length - 50} more files.\n`;
      }
      result += `\n`;
    }

    // Basic Token Pruner (approximately 4 chars per token)
    const tokenLimitChars = maxTokens * 4;
    if (result.length > tokenLimitChars) {
      console.warn(`Context exceeds character limit. Pruning context to ${tokenLimitChars} characters.`);
      return result.substring(0, tokenLimitChars) + '\n\n[Context truncated due to size limits]';
    }

    return result;
  }
}
