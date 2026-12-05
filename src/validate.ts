import { CharacterRecordV1Schema } from "./schema";
import { validateNode, type SchemaNode } from "./schemaValidate";
import type { CharacterRecordV1 } from "./types";

export type ValidationResult = {
  ok: boolean;
  errors: string[];
};

/**
 * Check a character record against CharacterRecordV1Schema: the same schema (and rules)
 * the character API validates saves with, so this predicts the server's answer.
 */
export function validateCharacterRecordV1(record: CharacterRecordV1 | unknown): ValidationResult {
  const errors: string[] = [];
  validateNode(record, CharacterRecordV1Schema as unknown as SchemaNode, "", errors);
  return { ok: errors.length === 0, errors };
}
