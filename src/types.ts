export type Armor = {
  id?: string;
  name?: string;
  keywords?: string[];
  keywordParams?: Record<string, string | number | boolean>;
  protection?: number;
  durability?: { current?: number; max?: number };
  bulk?: number;
  req?: string;
  cost?: number;
  special?: string;
  /** Gameplay-effect tags (e.g. "cool_under_fire+1") read by the rules calc. */
  gameplayEffects?: string[];
};

export type Weapon = {
  id?: string;
  name?: string;
  skillId?: string;
  useDC?: number;
  damage?: number;
  keywords?: string[];
  keywordParams?: Record<string, string | number | boolean>;
  range?: string;
  ammo?: number;
  bulk?: number;
  req?: string;
  cost?: number;
  damageType?: string;
  /** Gameplay-effect tags (e.g. "cool_under_fire+1") read by the rules calc. */
  gameplayEffects?: string[];
};

export type Feat = {
  name?: string;
  description?: string;
  statusEffects?: string;
  /** Gameplay-effect tags (e.g. "cool_under_fire+1") read by the rules calc. */
  gameplayEffects?: string[];
};

export type InventoryItem =
  | {
      id?: string;
      type: "item";
      name?: string;
      quantity?: number;
      uses?: string;
      bulk?: number;
      effect?: string;
      cost?: number;
      statusEffects?: string;
      gameplayEffects?: string[];
    }
  | {
      id?: string;
      type: "cyberware";
      name?: string;
      quantity?: number;
      bulk?: number;
      tier?: number;
      installationDifficulty?: number;
      requirements?: string;
      physicalImpact?: string;
      effect?: string;
      cost?: number;
      statusEffects?: string;
      gameplayEffects?: string[];
    }
  | {
      id?: string;
      type: "narcotics";
      name?: string;
      bulk?: number;
      quantity?: number;
      uses?: number;
      addictionScore?: number;
      legality?: string;
      effect?: string;
      cost?: number;
      statusEffects?: string;
      gameplayEffects?: string[];
    }
  | {
      id?: string;
      type: "hacker_gear";
      name?: string;
      quantity?: number;
      bulk?: number;
      cost?: number;
      notes?: string;
      systemTierAccess?: number;
      maxSoftwareTier?: number;
      tier?: number;
      gameplayEffects?: string[];
    };

export type CharacterSheetV1 = {
  schemaVersion?: 1;
  name?: string;
  attributes?: { phys?: number; ref?: number; soc?: number; ment?: number };
  stress?: { current?: number; cuf?: number; cufLoss?: number };
  wounds?: { light?: number; moderate?: number; heavy?: number };
  skills?: Record<string, number>;
  learningFocus?: "combat" | "education" | "vehicles";
  skillPoints?: number;
  weapons?: Weapon[];
  armor?: Armor;
  credits?: number;
  inventory?: InventoryItem[];
  indomitable?: boolean;
  feats?: Feat[];
  notes?: string;
};

export type CharacterRecordAttributeKey =
  | "phys"
  | "ref"
  | "soc"
  | "ment";

export type NanomancyState = {
  primaryField?: "burner" | "physic" | "kinetic";
  knownEffects?: string[];
  preferredND?: number;
};

export type CharacterRecordV1 = {

  id: string;
  name: string;
  background?: string;
  motivation?: string;
  attributes: Record<CharacterRecordAttributeKey, number>;
  skills: Record<string, number>;
  learningFocus?: "combat" | "education" | "vehicles";
  skillPoints?: number;
  stress?: { current?: number; cuf?: number; cufLoss?: number };
  wounds?: { light?: number; moderate?: number; heavy?: number };
  weapons?: Weapon[];
  armour?: Armor;
  armours?: Armor[];
  equippedArmourId?: string;
  nanomancy?: NanomancyState;
  inventory?: InventoryItem[];
  credits?: number;
  feats?: Feat[];
  indomitable?: boolean;
  notes?: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
  version: 1;
};
