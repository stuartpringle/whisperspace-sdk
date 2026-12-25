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

/** An implant's state on the character: absent, it's carried, not installed. */
export type CyberState = {
  installed?: boolean;
  booted?: boolean;
  /** Actions spent so far on booting it up. */
  boot?: number;
  damage?: number;
  glitchy?: boolean;
  /** Mantis Claws: out. */
  extended?: boolean;
  /** Rounds what it was activated for still lasts. */
  left?: number;
  /** Neural Accelerator: its stress is due at the end of the turn. */
  strain?: boolean;
  /** Rounds until it can be used again; -1: a new day. */
  cool?: number;
  /** Used so far today. */
  used?: number;
  /** Skull Popper. */
  mandate?: string;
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
      /** A mod: the id of the weapon or armour it's fitted to. */
      fittedTo?: string;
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
      cyber?: CyberState;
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
  /** Official effect ids. */
  knownEffects?: string[];
  preferredND?: number;
  /** Homebrew effects the character knows, kept as full copies (they count toward known effects too). */
  customEffects?: import("./nanomancy").NanomancyEffect[];
};

/** Empathy beyond what the Empath feats grant: homebrew abilities, kept as full copies (opt-in per path). */
export type EmpathyState = {
  /** `path` is the path's name ("reader", or a homebrew path's name from its "Empath: <Path>" feat). */
  abilities?: import("./empathy").CustomEmpathicAbility[];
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
  empathy?: EmpathyState;
  inventory?: InventoryItem[];
  credits?: number;
  feats?: Feat[];
  indomitable?: boolean;
  notes?: string;
  tags?: string[];
  /** Pictures (links to the API's media, as NPCs have): a portrait, and a round token for the VTT. */
  images?: { portrait?: string; token?: string };
  createdAt: string;
  updatedAt: string;
  version: 1;
};
