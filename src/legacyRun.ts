import { migrateLegacyKeys } from "./legacyKeys";

// Runs before anything else reads localStorage.
migrateLegacyKeys();
