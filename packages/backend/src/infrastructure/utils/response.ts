export interface StandardSuccessResponse<T> {
  success: true;
  data: T;
}

export interface StandardErrorResponse {
  success: false;
  error: {
    message: string;
    code: string;
  };
}

export const formatSuccess = <T>(data: T): StandardSuccessResponse<T> => {
  return {
    success: true,
    data
  };
};

export const formatError = (message: string, code: string): StandardErrorResponse => {
  return {
    success: false,
    error: {
      message,
      code
    }
  };
};
