export class ConvexError extends Error {
  data: unknown;

  constructor(data: unknown) {
    super(typeof data === "string" ? data : "Request failed");
    this.name = "ConvexError";
    this.data = data;
  }
}
