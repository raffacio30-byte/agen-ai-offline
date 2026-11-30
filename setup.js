import fs from 'fs';
import { execSync } from 'child_process';

console.log("🚀 Sedang merakit AI Agent Node.js Offline...");

// 1. Buat package.json
const packageJson = {
  name: "ai-agent-soal-offline",
  version: "1.0.0",
  type: "module",
  dependencies: {
    "node-llama-cpp": "^3.0.0"
  }
};
fs.writeFileSync('package.json', JSON.stringify(packageJson, null, 2));

// 2. Buat file utama AI Agent (agent.js) dengan fitur Tool Kalkulator
const kodeAgent = `import path from "path";
import { fileURLToPath } from "url";
import readline from "readline";
import { getLlama, LlamaChatSession, defineChatSessionFunction } from "node-llama-cpp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function jalankanAgent() {
  console.log("\\n⏳ Memuat otak AI lokal (100% Offline)...");
  const llama = await getLlama();
  const model = await llama.loadModel({
    modelPath: path.join(__dirname, "model.gguf"),
  });

  const context = await model.createContext({ contextSize: 2048 });

  // TOOL AGEN: Kalkulator otomatis agar AI tidak salah berhitung
  const kalkulatorTool = defineChatSessionFunction({
    description: "Gunakan alat ini untuk menghitung operasi matematika secara akurat.",
    params: {
      type: "object",
      properties: {
        ekspresi: {
          type: "string",
          description: "Rumus matematika dalam sintaks JavaScript, contoh: '125 * 48' atau 'Math.sqrt(144)'"
        }
      },
      required: ["ekspresi"]
    },
    async handler({ ekspresi }) {
      try {
        console.log(\`\\n   ⚙️ [Agent Tool] Menghitung: \${ekspresi}...\`);
        const hasil = Function(\`"use strict"; return (\${ekspresi})\`)();
        return String(hasil);
      } catch (e) {
        return "Error perhitungan";
      }
    }
  });

  const session = new LlamaChatSession({
    contextSequence: context.getSequence(),
    systemPrompt: "Kamu adalah AI Agent guru privat yang cerdas dan teliti. Jika ada soal hitungan, gunakan fungsi kalkulator yang tersedia. Jelaskan langkah penyelesaian soal secara jelas dalam Bahasa Indonesia.",
  });

  console.log("✅ AI Agent Siap! Matikan internet sekarang pun tetap jalan. (Ketik 'keluar' untuk berhenti)\\n");

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  const tanya = () => {
    rl.question("📝 Soal: ", async (input) => {
      if (input.trim().toLowerCase() === "keluar") {
        rl.close();
        process.exit(0);
      }
      if (!input.trim()) return tanya();

      process.stdout.write("🤖 Jawaban: ");
      await session.prompt(input, {
        functions: { kalkulator: kalkulatorTool },
        onTextChunk(chunk) {
          process.stdout.write(chunk);
        }
      });
      console.log("\\n" + "-".repeat(40) + "\\n");
      tanya();
    });
  };
  tanya();
}

jalankanAgent();
`;

fs.writeFileSync('agent.js', kodeAgent);
console.log("✅ File agent.js berhasil dibuat!");
