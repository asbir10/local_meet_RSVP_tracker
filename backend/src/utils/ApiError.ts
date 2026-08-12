export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }

  static badRequest(msg: string, code = 'BAD_REQUEST') { return new ApiError(400, code, msg); }
  static unauthorized(msg = 'Authentication required', code = 'UNAUTHORIZED') { return new ApiError(401, code, msg); }
  static forbidden(msg = 'You do not have permission to do this', code = 'FORBIDDEN') { return new ApiError(403, code, msg); }
  static notFound(msg = 'Resource not found', code = 'NOT_FOUND') { return new ApiError(404, code, msg); }
  static conflict(msg: string, code = 'CONFLICT') { return new ApiError(409, code, msg); }
  static unprocessable(msg: string, code = 'UNPROCESSABLE_ENTITY') { return new ApiError(422, code, msg); }
}
