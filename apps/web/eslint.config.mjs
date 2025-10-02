import { dirname } from "path";
import { fileURLToPath } from "url";
import createConfig from "@ra1o/config/eslint";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default createConfig(__dirname);
