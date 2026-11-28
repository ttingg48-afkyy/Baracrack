
"use client";

import { useEffect, useState } from "react";
import BaraMascot from "@/components/BaraMascot";

type Account = {
  email: string | null;
  last_login: string | null;
  status: string;
  expires_at: string | null;
  muted: boolean;
};

export default function JsonPanel({ onClose }: { onClose: () => void }) {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [users, setUsers] = useState<Account[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showCharacterEditor, setShowCharacterEditor] = useState(false);

  async function request(method: string, body?: Record<string, string>) {
    const response = await fetch("/api/control", {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Request gagal.");
    }

    return data;
  }

  async function loadUsers() {
    const data = await request("GET");
    setUsers(data.users || []);
  }

  useEffect(() => {
    let active = true;

    loadUsers()
      .then(() => {
        if (active) setUnlocked(true);
      })
      .catch(() => {
        if (active) setUnlocked(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function unlock() {
    if (busy || !pin) return;

    setBusy(true);
    setMessage("");

    try {
      await request("POST", { action: "unlock", pin });
      setPin("");
      await loadUsers();
      setUnlocked(true);
      setMessage("Panel berhasil dibuka.");
    } catch (error: any) {
      setMessage(error.message || "PIN salah.");
    } finally {
      setBusy(false);
    }
  }

  async function lock() {
    try {
      await request("POST", { action: "lock" });
    } catch {}

    setUnlocked(false);
    setShowCharacterEditor(false);
    setUsers([]);
    setPin("");
  }

  async function refresh() {
    setBusy(true);

    try {
      await loadUsers();
      setMessage("Data berhasil diperbarui.");
    } catch (error: any) {
      setMessage(error.message || "Gagal memuat data.");
      setUnlocked(false);
    } finally {
      setBusy(false);
    }
  }

  async function act(
    action: string,
    email: string,
    duration?: string
  ) {
    if (busy) return;

    setBusy(true);
    setMessage("");

    try {
      await request("POST", {
        action,
        email,
        duration: duration || "",
      });

      await loadUsers();
      setMessage(`${action.toUpperCase()} berhasil: ${email}`);
    } catch (error: any) {
      setMessage(error.message || "Aksi gagal.");
    } finally {
      setBusy(false);
    }
  }

  function askDuration(action: "ban" | "jail", email: string) {
    const duration = window.prompt(
      `Durasi ${action} untuk ${email}.\nContoh: 77day, 2hours, permanent`
    );

    if (duration) void act(action, email, duration);
  }

  const jsonText = JSON.stringify(
    users.map((user) => ({
      email: user.email,
      last_login: user.last_login,
      status: user.status,
      expires_at: user.expires_at,
      muted: user.muted,
    })),
    null,
    2
  );

  return (
    <div className="jsonOverlay">
      <section className="jsonPanel">
        <div className="jsonHeader">
          <div>
            <small>BARA CONTROL SYSTEM</small>
            <h2>JSON DATABASE</h2>
          </div>
          <button className="red" onClick={onClose}>
            CLOSE
          </button>
        </div>

        {!unlocked ? (
          <div className="jsonUnlock">
            <h3>PANEL LOCKED</h3>
            <p>Masukkan PIN untuk membuka pengelolaan akun.</p>

            <input
              type="password"
              value={pin}
              onChange={(event) => setPin(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void unlock();
              }}
              placeholder="PANEL PIN"
              autoComplete="current-password"
            />

            <button
              className="lime"
              disabled={busy || !pin}
              onClick={() => void unlock()}
            >
              {busy ? "CHECKING..." : "UNLOCK PANEL"}
            </button>
          </div>
        ) : (
          <>
            <div className="actions">
              <button
                className="amber"
                disabled={busy}
                onClick={() => void refresh()}
              >
                REFRESH DATA
              </button>

              <button className="red" onClick={() => void lock()}>
                LOCK PANEL
              </button>
            </div>

            <button
              className="lime"
              style={{
                width: "100%",
                minHeight: 46,
                margin: "14px 0",
                fontWeight: 900,
              }}
              onClick={() => setShowCharacterEditor(true)}
            >
              ✦ EDITOR KARAKTER
            </button>

            <div className="jsonCount">
              TOTAL ACCOUNT: {users.length}
            </div>

            <pre className="jsonOutput">{jsonText}</pre>

            <h3>ACCOUNT ACTIONS</h3>

            <div className="jsonAccounts">
              {users.map((user) => (
                <article className="jsonAccount" key={user.email}>
                  <b>{user.email || "NO EMAIL"}</b>

                  <small>
                    LOGIN: {user.last_login
                      ? new Date(user.last_login).toLocaleString()
                      : "NEVER"}
                  </small>

                  <small>
                    STATUS: {user.status} · MUTE: {user.muted ? "YES" : "NO"}
                  </small>

                  <div className="actions">
                    <button
                      disabled={busy}
                      onClick={() => askDuration("ban", user.email || "")}
                    >
                      BAN
                    </button>

                    <button
                      disabled={busy}
                      onClick={() => void act("unban", user.email || "")}
                    >
                      UNBAN
                    </button>

                    <button
                      disabled={busy}
                      onClick={() => askDuration("jail", user.email || "")}
                    >
                      JAIL
                    </button>

                    <button
                      disabled={busy}
                      onClick={() => void act("unjail", user.email || "")}
                    >
                      UNJAIL
                    </button>

                    <button
                      disabled={busy}
                      onClick={() => void act("mute", user.email || "")}
                    >
                      MUTE
                    </button>

                    <button
                      disabled={busy}
                      onClick={() => void act("unmute", user.email || "")}
                    >
                      UNMUTE
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {message && <div className="notice">{message}</div>}
      </section>

      {showCharacterEditor && unlocked && (
        <div
          className="bara-character-popup"
          onClick={() => setShowCharacterEditor(false)}
        >
          <section
            className="bara-character-popup-card"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="bara-character-popup-header">
              <div>
                <small>BARA SYSTEM</small>
                <h2>CHARACTER EDITOR</h2>
              </div>

              <button
                className="red"
                onClick={() => setShowCharacterEditor(false)}
              >
                ✕
              </button>
            </header>

            <BaraMascot editorMode />
          </section>
        </div>
      )}

      <style jsx global>{`
        .bara-character-popup {
          position: fixed;
          inset: 0;
          z-index: 100000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px;
          background: rgba(0, 0, 0, 0.88);
        }

        .bara-character-popup-card {
          width: min(520px, 100%);
          max-height: 94dvh;
          overflow-y: auto;
          padding: 14px;
          border: 1px solid #b9ef77;
          border-radius: 16px;
          background: #101a24;
          color: #edf4fb;
        }

        .bara-character-popup-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 14px;
        }

        .bara-character-popup-header h2 {
          margin: 4px 0 0;
          font-size: 17px;
        }

        .bara-character-popup-header small {
          color: #b9ef77;
        }
      `}</style>
    </div>
  );
}
