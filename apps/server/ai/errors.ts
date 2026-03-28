export class NonRetriableAIError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NonRetriableAIError";
  }
}

export class RetriableAIError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RetriableAIError";
  }
}
