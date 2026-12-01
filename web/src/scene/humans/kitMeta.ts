/**
 * Generated from blender/out/human_*_meta.json (tools/humans/gen_kit_meta.py).
 * Per-part triangle counts (full / low-tier LOD), the default colours of the
 * accent slots of body/legs/feet parts, and the fixed palette colours
 * (eyes, stripes, metal...) that live from palette slot 32 up.
 */

export interface HumanPartMeta { kind: string; style: string; defaults: Record<string, string>; tris: number; trisLow: number }
export interface HumanKitMeta { fixed: string[]; clips: string[]; parts: Record<string, HumanPartMeta> }

export const MALE_KIT_META: HumanKitMeta = {
 "fixed": [
  "#31251c",
  "#1b1c1e",
  "#1e3a2b",
  "#8d9196",
  "#e0b400",
  "#9c977c"
 ],
 "clips": [
  "CarryIdle",
  "CarryWalk",
  "Idle",
  "Interact",
  "Run",
  "Sit",
  "Talk",
  "Walk",
  "Wave"
 ],
 "parts": {
  "Body_Worker": {
   "kind": "body",
   "style": "Worker",
   "defaults": {
    "0": "#cead86",
    "3": "#969083",
    "4": "#b9642a",
    "16": "#b49413"
   },
   "tris": 3018,
   "trisLow": 1569
  },
  "Feet_Worker": {
   "kind": "feet",
   "style": "Worker",
   "defaults": {
    "6": "#3f3f3f",
    "10": "#242424"
   },
   "tris": 464,
   "trisLow": 241
  },
  "Legs_Worker": {
   "kind": "legs",
   "style": "Worker",
   "defaults": {
    "5": "#756440",
    "11": "#5c4e32"
   },
   "tris": 822,
   "trisLow": 427
  },
  "Body_Casual_2": {
   "kind": "body",
   "style": "Casual_2",
   "defaults": {
    "0": "#cead86",
    "3": "#969083"
   },
   "tris": 2806,
   "trisLow": 1459
  },
  "Feet_Casual_2": {
   "kind": "feet",
   "style": "Casual_2",
   "defaults": {
    "6": "#7d2734",
    "10": "#b4b4b4"
   },
   "tris": 552,
   "trisLow": 287
  },
  "Legs_Casual_2": {
   "kind": "legs",
   "style": "Casual_2",
   "defaults": {
    "5": "#333f47"
   },
   "tris": 734,
   "trisLow": 381
  },
  "Body_Casual_Hoodie": {
   "kind": "body",
   "style": "Casual_Hoodie",
   "defaults": {
    "0": "#cead86",
    "3": "#47375b"
   },
   "tris": 3048,
   "trisLow": 1584
  },
  "Feet_Casual_Hoodie": {
   "kind": "feet",
   "style": "Casual_Hoodie",
   "defaults": {
    "6": "#47375b",
    "10": "#b4b4b4"
   },
   "tris": 512,
   "trisLow": 266
  },
  "Legs_Casual_Hoodie": {
   "kind": "legs",
   "style": "Casual_Hoodie",
   "defaults": {
    "0": "#cead86",
    "5": "#333f47"
   },
   "tris": 758,
   "trisLow": 394
  },
  "Body_Farmer": {
   "kind": "body",
   "style": "Farmer",
   "defaults": {
    "0": "#cead86",
    "3": "#756440",
    "9": "#333f47"
   },
   "tris": 3358,
   "trisLow": 1746
  },
  "Feet_Farmer": {
   "kind": "feet",
   "style": "Farmer",
   "defaults": {
    "6": "#756440",
    "10": "#5c4e32"
   },
   "tris": 384,
   "trisLow": 199
  },
  "Legs_Farmer": {
   "kind": "legs",
   "style": "Farmer",
   "defaults": {
    "5": "#333f47"
   },
   "tris": 918,
   "trisLow": 477
  },
  "Body_Punk": {
   "kind": "body",
   "style": "Punk",
   "defaults": {
    "0": "#cead86",
    "3": "#242424",
    "9": "#b4b4b4"
   },
   "tris": 2958,
   "trisLow": 1538
  },
  "Feet_Punk": {
   "kind": "feet",
   "style": "Punk",
   "defaults": {
    "0": "#cead86",
    "6": "#242424"
   },
   "tris": 552,
   "trisLow": 287
  },
  "Legs_Punk": {
   "kind": "legs",
   "style": "Punk",
   "defaults": {
    "0": "#cead86",
    "5": "#333f47"
   },
   "tris": 746,
   "trisLow": 387
  },
  "Scalp": {
   "kind": "scalp",
   "style": "Scalp",
   "defaults": {},
   "tris": 140,
   "trisLow": 140
  },
  "Hat_hard_hat": {
   "kind": "hat",
   "style": "hard_hat",
   "defaults": {},
   "tris": 320,
   "trisLow": 240
  },
  "Head_Base": {
   "kind": "head",
   "style": "Base",
   "defaults": {},
   "tris": 356,
   "trisLow": 185
  },
  "Hair_slick": {
   "kind": "hair",
   "style": "slick",
   "defaults": {},
   "tris": 1936,
   "trisLow": 1006
  },
  "Hair_curly": {
   "kind": "hair",
   "style": "curly",
   "defaults": {},
   "tris": 1180,
   "trisLow": 613
  },
  "Hair_long": {
   "kind": "hair",
   "style": "long",
   "defaults": {},
   "tris": 1396,
   "trisLow": 725
  },
  "Hair_mohawk": {
   "kind": "hair",
   "style": "mohawk",
   "defaults": {},
   "tris": 504,
   "trisLow": 262
  },
  "Hair_ponytail": {
   "kind": "hair",
   "style": "ponytail",
   "defaults": {},
   "tris": 1390,
   "trisLow": 722
  },
  "Hair_bob": {
   "kind": "hair",
   "style": "bob",
   "defaults": {},
   "tris": 2029,
   "trisLow": 1055
  },
  "Hat_cowboy": {
   "kind": "hat",
   "style": "cowboy",
   "defaults": {},
   "tris": 320,
   "trisLow": 240
  },
  "Facial_stubble": {
   "kind": "facial",
   "style": "stubble",
   "defaults": {},
   "tris": 58,
   "trisLow": 58
  },
  "Facial_short_beard": {
   "kind": "facial",
   "style": "short_beard",
   "defaults": {},
   "tris": 1016,
   "trisLow": 762
  },
  "Facial_full_beard": {
   "kind": "facial",
   "style": "full_beard",
   "defaults": {},
   "tris": 1104,
   "trisLow": 828
  },
  "Facial_mustache": {
   "kind": "facial",
   "style": "mustache",
   "defaults": {},
   "tris": 120,
   "trisLow": 120
  },
  "Facial_goatee": {
   "kind": "facial",
   "style": "goatee",
   "defaults": {},
   "tris": 288,
   "trisLow": 216
  },
  "Hat_trucker_cap": {
   "kind": "hat",
   "style": "trucker_cap",
   "defaults": {},
   "tris": 240,
   "trisLow": 179
  },
  "Hat_beanie": {
   "kind": "hat",
   "style": "beanie",
   "defaults": {},
   "tris": 280,
   "trisLow": 210
  },
  "Hat_bandana": {
   "kind": "hat",
   "style": "bandana",
   "defaults": {},
   "tris": 268,
   "trisLow": 200
  },
  "Hat_welding_cap": {
   "kind": "hat",
   "style": "welding_cap",
   "defaults": {},
   "tris": 224,
   "trisLow": 167
  },
  "Eyes_safety_glasses": {
   "kind": "eyes",
   "style": "safety_glasses",
   "defaults": {},
   "tris": 88,
   "trisLow": 88
  },
  "Eyes_welding_goggles": {
   "kind": "eyes",
   "style": "welding_goggles",
   "defaults": {},
   "tris": 140,
   "trisLow": 140
  },
  "Ear_Muffs": {
   "kind": "ears",
   "style": "earmuffs",
   "defaults": {},
   "tris": 140,
   "trisLow": 140
  },
  "Belt_Tool": {
   "kind": "belt",
   "style": "tool",
   "defaults": {},
   "tris": 156,
   "trisLow": 156
  },
  "Vest_HiVis": {
   "kind": "vest",
   "style": "hivis",
   "defaults": {},
   "tris": 462,
   "trisLow": 240
  }
 }
};

export const FEMALE_KIT_META: HumanKitMeta = {
 "fixed": [
  "#31251c",
  "#1b1c1e",
  "#1e3a2b",
  "#8d9196",
  "#e0b400",
  "#b4b4b4",
  "#af8749",
  "#5c4e32"
 ],
 "clips": [
  "CarryIdle",
  "CarryWalk",
  "Idle",
  "Interact",
  "Run",
  "Sit",
  "Talk",
  "Walk",
  "Wave"
 ],
 "parts": {
  "Body_Worker": {
   "kind": "body",
   "style": "Worker",
   "defaults": {
    "0": "#cead86",
    "3": "#b4b4b4",
    "4": "#b9642a",
    "16": "#b49413"
   },
   "tris": 2610,
   "trisLow": 1357
  },
  "Feet_Worker": {
   "kind": "feet",
   "style": "Worker",
   "defaults": {
    "0": "#cead86",
    "6": "#312e2b"
   },
   "tris": 522,
   "trisLow": 271
  },
  "Legs_Worker": {
   "kind": "legs",
   "style": "Worker",
   "defaults": {
    "5": "#756440",
    "11": "#5c4e32"
   },
   "tris": 832,
   "trisLow": 432
  },
  "Body_Casual": {
   "kind": "body",
   "style": "Casual",
   "defaults": {
    "0": "#cead86",
    "3": "#b4b4b4"
   },
   "tris": 2654,
   "trisLow": 1380
  },
  "Feet_Casual": {
   "kind": "feet",
   "style": "Casual",
   "defaults": {
    "0": "#cead86",
    "6": "#3f3f3f"
   },
   "tris": 538,
   "trisLow": 279
  },
  "Legs_Casual": {
   "kind": "legs",
   "style": "Casual",
   "defaults": {
    "5": "#9e6238"
   },
   "tris": 706,
   "trisLow": 367
  },
  "Body_Adventurer": {
   "kind": "body",
   "style": "Adventurer",
   "defaults": {
    "0": "#cead86",
    "3": "#585236",
    "9": "#464025"
   },
   "tris": 4066,
   "trisLow": 2114
  },
  "Feet_Adventurer": {
   "kind": "feet",
   "style": "Adventurer",
   "defaults": {
    "6": "#756440",
    "10": "#5c4e32"
   },
   "tris": 772,
   "trisLow": 401
  },
  "Legs_Adventurer": {
   "kind": "legs",
   "style": "Adventurer",
   "defaults": {
    "0": "#cead86",
    "5": "#585236",
    "11": "#756440"
   },
   "tris": 1328,
   "trisLow": 690
  },
  "Body_Punk": {
   "kind": "body",
   "style": "Punk",
   "defaults": {
    "0": "#cead86",
    "3": "#681d65",
    "9": "#312e2b"
   },
   "tris": 3118,
   "trisLow": 1621
  },
  "Feet_Punk": {
   "kind": "feet",
   "style": "Punk",
   "defaults": {
    "6": "#312e2b",
    "10": "#3f3f3f"
   },
   "tris": 720,
   "trisLow": 374
  },
  "Legs_Punk": {
   "kind": "legs",
   "style": "Punk",
   "defaults": {
    "0": "#cead86",
    "5": "#312e2b"
   },
   "tris": 732,
   "trisLow": 380
  },
  "Body_Suit": {
   "kind": "body",
   "style": "Suit",
   "defaults": {
    "0": "#cead86",
    "3": "#312e2b",
    "9": "#b4b4b4"
   },
   "tris": 2738,
   "trisLow": 1423
  },
  "Feet_Suit": {
   "kind": "feet",
   "style": "Suit",
   "defaults": {
    "0": "#cead86",
    "6": "#312e2b"
   },
   "tris": 522,
   "trisLow": 271
  },
  "Legs_Suit": {
   "kind": "legs",
   "style": "Suit",
   "defaults": {
    "5": "#312e2b"
   },
   "tris": 696,
   "trisLow": 361
  },
  "Scalp": {
   "kind": "scalp",
   "style": "Scalp",
   "defaults": {},
   "tris": 246,
   "trisLow": 127
  },
  "Hat_hard_hat": {
   "kind": "hat",
   "style": "hard_hat",
   "defaults": {},
   "tris": 320,
   "trisLow": 240
  },
  "Head_Base": {
   "kind": "head",
   "style": "Base",
   "defaults": {},
   "tris": 400,
   "trisLow": 208
  },
  "Hair_slick": {
   "kind": "hair",
   "style": "slick",
   "defaults": {},
   "tris": 1936,
   "trisLow": 1006
  },
  "Hair_curly": {
   "kind": "hair",
   "style": "curly",
   "defaults": {},
   "tris": 1180,
   "trisLow": 613
  },
  "Hair_long": {
   "kind": "hair",
   "style": "long",
   "defaults": {},
   "tris": 1396,
   "trisLow": 725
  },
  "Hair_mohawk": {
   "kind": "hair",
   "style": "mohawk",
   "defaults": {},
   "tris": 504,
   "trisLow": 262
  },
  "Hair_ponytail": {
   "kind": "hair",
   "style": "ponytail",
   "defaults": {},
   "tris": 1390,
   "trisLow": 722
  },
  "Hair_bob": {
   "kind": "hair",
   "style": "bob",
   "defaults": {},
   "tris": 2029,
   "trisLow": 1055
  },
  "Hat_cowboy": {
   "kind": "hat",
   "style": "cowboy",
   "defaults": {},
   "tris": 320,
   "trisLow": 240
  },
  "Facial_stubble": {
   "kind": "facial",
   "style": "stubble",
   "defaults": {},
   "tris": 72,
   "trisLow": 72
  },
  "Facial_short_beard": {
   "kind": "facial",
   "style": "short_beard",
   "defaults": {},
   "tris": 1392,
   "trisLow": 1044
  },
  "Facial_full_beard": {
   "kind": "facial",
   "style": "full_beard",
   "defaults": {},
   "tris": 1560,
   "trisLow": 1170
  },
  "Facial_mustache": {
   "kind": "facial",
   "style": "mustache",
   "defaults": {},
   "tris": 120,
   "trisLow": 120
  },
  "Facial_goatee": {
   "kind": "facial",
   "style": "goatee",
   "defaults": {},
   "tris": 456,
   "trisLow": 342
  },
  "Hat_trucker_cap": {
   "kind": "hat",
   "style": "trucker_cap",
   "defaults": {},
   "tris": 244,
   "trisLow": 183
  },
  "Hat_beanie": {
   "kind": "hat",
   "style": "beanie",
   "defaults": {},
   "tris": 288,
   "trisLow": 216
  },
  "Hat_bandana": {
   "kind": "hat",
   "style": "bandana",
   "defaults": {},
   "tris": 268,
   "trisLow": 200
  },
  "Hat_welding_cap": {
   "kind": "hat",
   "style": "welding_cap",
   "defaults": {},
   "tris": 224,
   "trisLow": 167
  },
  "Eyes_safety_glasses": {
   "kind": "eyes",
   "style": "safety_glasses",
   "defaults": {},
   "tris": 88,
   "trisLow": 88
  },
  "Eyes_welding_goggles": {
   "kind": "eyes",
   "style": "welding_goggles",
   "defaults": {},
   "tris": 140,
   "trisLow": 140
  },
  "Ear_Muffs": {
   "kind": "ears",
   "style": "earmuffs",
   "defaults": {},
   "tris": 140,
   "trisLow": 140
  },
  "Belt_Tool": {
   "kind": "belt",
   "style": "tool",
   "defaults": {},
   "tris": 156,
   "trisLow": 156
  },
  "Vest_HiVis": {
   "kind": "vest",
   "style": "hivis",
   "defaults": {},
   "tris": 280,
   "trisLow": 145
  }
 }
};
