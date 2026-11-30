import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import readline from "readline";
import { getLlama, LlamaChatSession, defineChatSessionFunction } from "node-llama-cpp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function jalankanAgent() {
  console.log("\n⏳ Memuat otak AI lokal (Anti-Loop Mode)...");
  const llama = await getLlama();
  const model = await llama.loadModel({
    modelPath: path.join(__dirname, "model.gguf"),
  });

  // Perbesar memori konteks menjadi 4096 agar muat menulis kode HTML
  const context = await model.createContext({ contextSize: 4096 });

  // TOOL 1: Kalkulator
  const kalkulatorTool = defineChatSessionFunction({
    description: "Menghitung operasi matematika secara akurat.",
    params: {
      type: "object",
      properties: {
        ekspresi: { type: "string", description: "Rumus matematika JS, misal: '125 * 48'" }
      },
      required: ["ekspresi"]
    },
    async handler({ ekspresi }) {
      try {
        console.log(`\n   ⚙️ [Tool Kalkulator] Menghitung: ${ekspresi}...`);
        return String(Function(`"use strict"; return (${ekspresi})`)());
      } catch {
        return "Error perhitungan";
      }
    }
  });

  // TOOL 2: Menyimpan kode ke dalam file HTML langsung
  const simpanFileTool = defineChatSessionFunction({
    description: "Simpan kode HTML atau teks ke dalam file lokal.",
    params: {
      type: "object",
      properties: {
        namaFile: { type: "string", description: "Nama file, contoh: 'motion.html'" },
        isiKode: { type: "string", description: "Kode lengkap HTML/CSS/JS yang akan disimpan" }
      },
      required: ["namaFile", "isiKode"]
    },
    async handler({ namaFile, isiKode }) {
      fs.writeFileSync(path.join(__dirname, namaFile), isiKode);
      console.log(`\n   💾 [Tool File] Berhasil membuat file: ${namaFile}`);
      return `File ${namaFile} berhasil disimpan.`;
    }
  });

  const session = new LlamaChatSession({
    contextSequence: context.getSequence(),
    systemPrompt: "Kamu adalah AI Agent asisten belajar dan coding yang ringkas, jelas, dan akurat dalam Bahasa Indonesia. Jangan pernah mengulang-ulang kalimat yang sama.",
  });

  console.log("✅ AI Agent Siap! (Ketik 'reset' jika ingin hapus ingatan, 'keluar' untuk berhenti)\n");

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  const tanya = () => {
    rl.question("📝 Kamu: ", async (input) => {
      const teks = input.trim();
      if (teks.toLowerCase() === "keluar") {
        rl.close();
        process.exit(0);
      }
      if (teks.toLowerCase() === "reset") {
        session.resetChatHistory();
        console.log("🔄 Ingatan AI di-reset!\n");
        return tanya();
      }
      if (!teks) return tanya();

      process.stdout.write("🤖 AI: ");
      await session.prompt(teks, {
        functions: { kalkulator: kalkulatorTool, simpanFile: simpanFileTool },
        maxTokens: 1024, // Batasi panjang jawaban agar tidak nge-loop tanpa henti
        temperature: 0.6,
        repeatPenalty: {
          penalty: 1.2, // Hukum AI jika mulai mengulang kata yang sama
          lastTokens: 64
        },
        onTextChunk(chunk) {
          process.stdout.write(chunk);
        }
      });
      console.log("\n" + "-".repeat(40) + "\n");
      tanya();
    });
  };
  tanya();
}

jalankanAgent();
