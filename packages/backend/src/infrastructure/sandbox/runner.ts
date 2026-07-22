import axios from 'axios';
import { exec } from 'child_process';
import { promisify } from 'util';
import { config } from '../../config';

const execAsync = promisify(exec);

export interface ExecutionRequest {
  languageId: number;
  sourceCode: string;
  stdin?: string;
}

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  compileError?: string;
  status: {
    id: number;
    description: string;
  };
  time?: string;
  memory?: number;
}

// Map extensions or basic languages to local exec for mocks
const runLocalMock = async (languageId: number, code: string, stdin?: string): Promise<ExecutionResult> => {
  console.log(`Running local mock execution for languageId: ${languageId}`);
  
  // Basic JS runner fallback using Node
  if (languageId === 63 || languageId === 93) {
    try {
      // Escape code double quotes for simple node command line execution or use a temp file
      // To bypass OS-level escaping bugs, write code to a transient command shell or run safe evaluation
      const escapedCode = code.replace(/`/g, '\\`').replace(/\$/g, '\\$');
      
      const { stdout, stderr } = await execAsync(`node -e "${escapedCode.replace(/"/g, '\\"')}"`, {
        timeout: 5000,
        maxBuffer: 1024 * 1024
      });

      return {
        stdout: stdout.trim(),
        stderr: stderr.trim(),
        status: { id: 3, description: 'Accepted' }
      };
    } catch (err: any) {
      return {
        stdout: err.stdout?.trim() || '',
        stderr: err.stderr?.trim() || err.message || 'Execution error',
        status: { id: 11, description: 'Runtime Error' }
      };
    }
  }

  // Basic Python runner fallback using python
  if (languageId === 71) {
    try {
      const escapedCode = code.replace(/"/g, '\\"');
      const { stdout, stderr } = await execAsync(`python -c "${escapedCode}"`, {
        timeout: 5000,
        maxBuffer: 1024 * 1024
      });

      return {
        stdout: stdout.trim(),
        stderr: stderr.trim(),
        status: { id: 3, description: 'Accepted' }
      };
    } catch (err: any) {
      return {
        stdout: err.stdout?.trim() || '',
        stderr: err.stderr?.trim() || err.message || 'Execution error',
        status: { id: 11, description: 'Runtime Error' }
      };
    }
  }

  return {
    stdout: '',
    stderr: `Language ID ${languageId} execution is only supported when Judge0 API credentials are configured in your environment.`,
    status: { id: 13, description: 'Internal Error' }
  };
};

export const executeCode = async (req: ExecutionRequest): Promise<ExecutionResult> => {
  // Check if Judge0 is configured, otherwise fallback to local evaluation
  if (!config.judge0ApiKey) {
    return runLocalMock(req.languageId, req.sourceCode, req.stdin);
  }

  try {
    // Submit code to Judge0
    const submitResponse = await axios.post(
      `${config.judge0ApiUrl}/submissions`,
      {
        source_code: Buffer.from(req.sourceCode).toString('base64'),
        language_id: req.languageId,
        stdin: req.stdin ? Buffer.from(req.stdin).toString('base64') : undefined
      },
      {
        headers: {
          'x-rapidapi-host': new URL(config.judge0ApiUrl).hostname,
          'x-rapidapi-key': config.judge0ApiKey,
          'Content-Type': 'application/json'
        },
        params: {
          base64_encoded: 'true',
          fields: '*'
        }
      }
    );

    const { token } = submitResponse.data;
    if (!token) {
      throw new Error('Judge0 returned no submission token.');
    }

    // Poll Judge0 for results (max 10 retries, 1s sleep)
    for (let retry = 0; retry < 10; retry++) {
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const statusResponse = await axios.get(
        `${config.judge0ApiUrl}/submissions/${token}`,
        {
          headers: {
            'x-rapidapi-host': new URL(config.judge0ApiUrl).hostname,
            'x-rapidapi-key': config.judge0ApiKey
          },
          params: {
            base64_encoded: 'true',
            fields: '*'
          }
        }
      );

      const status = statusResponse.data.status;
      if (status.id > 2) {
        // Run has finished (e.g. Accepted, Runtime Error, Time Limit Exceeded)
        const data = statusResponse.data;
        return {
          stdout: data.stdout ? Buffer.from(data.stdout, 'base64').toString('utf8') : '',
          stderr: data.stderr ? Buffer.from(data.stderr, 'base64').toString('utf8') : '',
          compileError: data.compile_output ? Buffer.from(data.compile_output, 'base64').toString('utf8') : undefined,
          status: {
            id: status.id,
            description: status.description
          },
          time: data.time,
          memory: data.memory
        };
      }
    }

    return {
      stdout: '',
      stderr: 'Code execution request timed out during sandbox dispatch.',
      status: { id: 5, description: 'Time Limit Exceeded' }
    };
  } catch (error: any) {
    console.error('Judge0 invocation failed:', error.message);
    // If API requests fail, fall back to local execution
    return runLocalMock(req.languageId, req.sourceCode, req.stdin);
  }
};
