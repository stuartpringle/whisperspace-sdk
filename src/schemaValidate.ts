/**
 * A small JSON-schema checker for the sdk's record schemas (type, enum, required,
 * properties, additionalProperties, items, minimum, maximum). It follows the same rules as the
 * character API's PHP validator, which reads the JSON copies of the same schemas, so a record
 * that passes here passes on the server.
 */
export type SchemaNode = {
  type?: string;
  enum?: readonly unknown[];
  required?: readonly string[];
  properties?: Record<string, SchemaNode>;
  additionalProperties?: boolean | SchemaNode;
  items?: SchemaNode;
  minimum?: number;
  maximum?: number;
};

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validateNode(value: unknown, schema: SchemaNode, path: string, errors: string[]): void {
  const at = path === "" ? "value" : path;
  const child = (key: string | number) =>
    typeof key === "number" ? `${path}[${key}]` : path === "" ? key : `${path}.${key}`;

  switch (schema.type) {
    case "object": {
      if (!isPlainObject(value)) {
        errors.push(`${at} must be an object`);
        return;
      }
      // undefined means absent: JSON.stringify drops it, so the server never sees the key.
      for (const key of schema.required ?? []) {
        if (value[key] === undefined) errors.push(`${child(key)} is required`);
      }
      for (const [key, val] of Object.entries(value)) {
        if (val === undefined) continue;
        const sub = schema.properties?.[key];
        if (sub) validateNode(val, sub, child(key), errors);
        else if (schema.additionalProperties === false) errors.push(`${child(key)} is not allowed`);
        else if (typeof schema.additionalProperties === "object") validateNode(val, schema.additionalProperties, child(key), errors);
      }
      return;
    }
    case "array": {
      if (!Array.isArray(value)) {
        errors.push(`${at} must be an array`);
        return;
      }
      if (schema.items) value.forEach((item, i) => validateNode(item, schema.items!, child(i), errors));
      return;
    }
    case "string":
      if (typeof value !== "string") {
        errors.push(`${at} must be a string`);
        return;
      }
      break;
    case "number":
      if (typeof value !== "number" || !Number.isFinite(value)) {
        errors.push(`${at} must be a number`);
        return;
      }
      if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${at} must be at least ${schema.minimum}`);
      if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${at} must be at most ${schema.maximum}`);
      break;
    case "boolean":
      if (typeof value !== "boolean") {
        errors.push(`${at} must be a boolean`);
        return;
      }
      break;
  }
  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${at} must be one of: ${schema.enum.join(", ")}`);
  }
}
