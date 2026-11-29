
"use client";

import { useState } from "react";
import "./TelegramGuide.css";

const guide = [
  {
    title: "1. Buat bot Telegram",
    text: `Pertama, buka aplikasi Telegram.

Cari akun resmi @BotFather.
Pastikan akun yang kamu buka adalah BotFather resmi.

Tekan START, lalu kirim perintah:
/newbot

BotFather akan meminta nama bot.
Contoh:
Bara Assistant

Selanjutnya BotFather meminta username bot.
Username wajib diakhiri dengan kata bot.
Contoh:
BaraAssistantBot

Kalau berhasil, BotFather akan mengirimkan token API bot kamu.`,
    command: "/newbot",
  },
  {
    title: "2. Simpan token bot",
    text: `Setelah bot berhasil dibuat, BotFather akan memberikan token API.

Token ini digunakan untuk menghubungkan program Python dengan bot Telegram.

Salin token tersebut dan simpan di tempat aman.

JANGAN kirim token ke orang lain.
JANGAN upload token ke GitHub.
JANGAN memasukkan token ke kode frontend atau website publik.

Kalau token bocor, buka @BotFather dan gunakan /revoke untuk menggantinya.`,
    command: "",
  },
  {
    title: "3. Siapkan Python",
    text: `Bot ini menggunakan Python.

Jika menggunakan Ubuntu atau VPS, buka terminal lalu jalankan:

sudo apt update

sudo apt install python3 python3-pip python3-venv -y

Periksa instalasi:

python3 --version

pip3 --version

Kalau versi Python muncul, berarti Python sudah tersedia.`,
    command: `sudo apt update
sudo apt install python3 python3-pip python3-venv -y
python3 --version
pip3 --version`,
  },
  {
    title: "4. Buat folder project",
    text: `Sekarang buat folder khusus untuk bot.

Jalankan:

mkdir telegram-bot

Masuk ke folder:

cd telegram-bot

Buat virtual environment:

python3 -m venv venv

Aktifkan:

source venv/bin/activate

Kalau berhasil, terminal biasanya menampilkan tulisan (venv).`,
    command: `mkdir telegram-bot
cd telegram-bot
python3 -m venv venv
source venv/bin/activate`,
  },
  {
    title: "5. Instal library Telegram",
    text: `Bot membutuhkan library python-telegram-bot.

Jalankan perintah:

pip install --upgrade pip

pip install python-telegram-bot

Tunggu sampai proses instalasi selesai.

Periksa library:

pip show python-telegram-bot

Kalau informasi package muncul, library sudah terpasang.`,
    command: `pip install --upgrade pip
pip install python-telegram-bot
pip show python-telegram-bot`,
  },
  {
    title: "6. Buat file bot.py",
    text: `Buat file bernama bot.py.

Jalankan:

nano bot.py

Masukkan kode bot berikut.

Ganti MASUKKAN_TOKEN_BOT dengan token dari BotFather.`,
    command: `import os
from telegram import Update
from telegram.ext import (
    Application,
    CommandHandler,
    ContextTypes
)

TOKEN = os.getenv("BOT_TOKEN")

async def start(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    await update.message.reply_text(
        "Halo! Bot berhasil dijalankan. 🤖"
    )

async def help_command(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    await update.message.reply_text(
        "Perintah tersedia:\\n"
        "/start - Memulai bot\\n"
        "/help - Bantuan"
    )

def main():
    if not TOKEN:
        raise RuntimeError(
            "BOT_TOKEN belum diatur!"
        )

    app = Application.builder().token(TOKEN).build()

    app.add_handler(CommandHandler("start", start))
    app.add_handler(CommandHandler("help", help_command))

    print("BARA TELEGRAM BOT AKTIF")
    app.run_polling()

if __name__ == "__main__":
    main()`,
  },
  {
    title: "7. Masukkan token dengan aman",
    text: `Jangan menulis token langsung di dalam kode.

Di terminal, jalankan:

export BOT_TOKEN="TOKEN_DARI_BOTFATHER"

Ganti TOKEN_DARI_BOTFATHER dengan token asli milik bot kamu.

Contoh format:

export BOT_TOKEN="123456789:ABC_TOKEN_CONTOH"

Contoh tersebut hanya format, bukan token yang bisa digunakan.

Token ini berlaku untuk sesi terminal saat ini.`,
    command: `export BOT_TOKEN="TOKEN_DARI_BOTFATHER"`,
  },
  {
    title: "8. Jalankan bot",
    text: `Pastikan masih berada di folder project dan virtual environment aktif.

Jalankan:

python3 bot.py

Kalau berhasil, terminal akan menampilkan:

BARA TELEGRAM BOT AKTIF

Biarkan proses tersebut tetap berjalan.

Jangan tutup terminal jika bot masih ingin aktif.`,
    command: `python3 bot.py`,
  },
  {
    title: "9. Tes bot di Telegram",
    text: `Buka Telegram.

Cari username bot yang tadi dibuat.

Tekan START atau kirim:

/start

Bot seharusnya membalas:

Halo! Bot berhasil dijalankan. 🤖

Coba juga:

/help

Jika kedua perintah dibalas, berarti bot sudah berhasil terhubung.`,
    command: `/start
/help`,
  },
  {
    title: "10. Menjalankan bot di background",
    text: `Kalau ingin bot tetap berjalan setelah terminal ditutup, kamu bisa memakai nohup.

Jalankan:

nohup python3 bot.py > bot.log 2>&1 &

Periksa proses:

ps aux | grep bot.py

Lihat log:

tail -f bot.log

Untuk menghentikan bot, cari PID prosesnya lalu jalankan:

kill PID

Ganti PID dengan nomor proses yang benar.`,
    command: `nohup python3 bot.py > bot.log 2>&1 &
ps aux | grep bot.py
tail -f bot.log`,
  },
  {
    title: "11. Mengatasi error",
    text: `ERROR: No module named telegram

Solusi:
Aktifkan virtual environment dan jalankan:
pip install python-telegram-bot

ERROR: BOT_TOKEN belum diatur!

Solusi:
Atur kembali token:
export BOT_TOKEN="TOKEN_KAMU"

Unauthorized

Solusi:
Periksa token dari BotFather. Pastikan tidak ada karakter yang terpotong.

Conflict: terminated by other getUpdates request

Solusi:
Jangan menjalankan dua proses polling dengan token yang sama. Hentikan proses bot lama sebelum menjalankan yang baru.

Bot tidak membalas

Solusi:
Periksa koneksi internet, token, log, dan pastikan proses bot masih berjalan.`,
    command: `pip install python-telegram-bot
export BOT_TOKEN="TOKEN_KAMU"
ps aux | grep bot.py
tail -f bot.log`,
  },
  {
    title: "12. Instalasi selesai",
    text: `Selamat! Bot Telegram kamu sudah berhasil dibuat dan dijalankan.

Checklist akhir:

1. Bot dibuat lewat BotFather.
2. Token berhasil disimpan.
3. Python sudah terpasang.
4. Library Telegram sudah terpasang.
5. File bot.py sudah dibuat.
6. Token sudah diatur.
7. Bot berhasil dijalankan.
8. Perintah /start berhasil dibalas.
9. Perintah /help berhasil dibalas.

Simpan token dengan aman dan jangan membagikannya kepada siapa pun.

Selesai. Bot Telegram siap digunakan! 🤖`,
    command: "",
  },
];

export default function TelegramGuide() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      const area = document.createElement("textarea");
      area.value = value;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  }

  const current = guide[active];

  return (
    <>
      <button
        className="tg-guide-trigger"
        onClick={() => setOpen(true)}
        type="button"
      >
        <span className="tg-guide-icon">📑</span>
        <span>Panduan</span>
      </button>

      {open && (
        <div
          className="tg-guide-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <section
            className="tg-guide-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Panduan instalasi bot Telegram"
          >
            <header className="tg-guide-header">
              <div>
                <div className="tg-guide-eyebrow">
                  BARA TERMINAL • DOCUMENTATION
                </div>
                <h2>Panduan Bot Telegram</h2>
                <p>Petunjuk lengkap dari awal sampai selesai.</p>
              </div>

              <button
                className="tg-guide-close"
                onClick={() => setOpen(false)}
                aria-label="Tutup panduan"
                type="button"
              >
                ×
              </button>
            </header>

            <div className="tg-guide-progress">
              <div
                className="tg-guide-progress-fill"
                style={{
                  width: `${((active + 1) / guide.length) * 100}%`,
                }}
              />
            </div>

            <div className="tg-guide-body">
              <aside className="tg-guide-sidebar">
                <div className="tg-guide-sidebar-title">
                  DAFTAR LANGKAH
                </div>

                {guide.map((item, index) => (
                  <button
                    type="button"
                    key={index}
                    className={
                      active === index
                        ? "tg-guide-step active"
                        : "tg-guide-step"
                    }
                    onClick={() => setActive(index)}
                  >
                    <span className="tg-guide-step-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span>{item.title.replace(/^\d+\.\s*/, "")}</span>
                  </button>
                ))}
              </aside>

              <main className="tg-guide-content">
                <div className="tg-guide-content-top">
                  <span>LANGKAH {String(active + 1).padStart(2, "0")}</span>
                  <span>{guide.length} LANGKAH</span>
                </div>

                <h3>{current.title}</h3>

                <pre className="tg-guide-description">
                  {current.text}
                </pre>

                {current.command && (
                  <div className="tg-guide-code">
                    <div className="tg-guide-code-header">
                      <span>COMMAND / CODE</span>
                      <button
                        type="button"
                        onClick={() => copyText(current.command)}
                      >
                        {copied ? "✓ TERSALIN" : "SALIN KODE"}
                      </button>
                    </div>
                    <pre>{current.command}</pre>
                  </div>
                )}

                <div className="tg-guide-bottom">
                  <button
                    type="button"
                    className="tg-guide-copy-all"
                    onClick={() =>
                      copyText(
                        guide
                          .map(
                            (item) =>
                              `${item.title}\n\n${item.text}\n\n${
                                item.command
                                  ? "Kode:\n" + item.command
                                  : ""
                              }`
                          )
                          .join("\n\n--------------------\n\n")
                      )
                    }
                  >
                    {copied ? "✓ TERSALIN" : "SALIN SELURUH PANDUAN"}
                  </button>

                  <div className="tg-guide-navigation">
                    <button
                      type="button"
                      disabled={active === 0}
                      onClick={() => setActive((value) => value - 1)}
                    >
                      ← Sebelumnya
                    </button>

                    {active < guide.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setActive((value) => value + 1)}
                      >
                        Selanjutnya →
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setOpen(false)}
                      >
                        Selesai ✓
                      </button>
                    )}
                  </div>
                </div>
              </main>
            </div>
          </section>
        </div>
      )}
    </>
  );
    }
