
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");

const app = express();
const PORT = process.env.PORT || 10000;

app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || false
}));

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return cb(new Error("Format kudu JPG, PNG, utawa WebP."));
    }
    cb(null, true);
  }
});

app.get("/", (req, res) => {
  res.json({ app: "HANIF FOTO ULTRA", status: "online" });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/process", (req, res) => {
  upload.single("photo")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }

    if (!req.file) {
      return res.status(400).json({ error: "Pilih foto dhisik." });
    }

    const input = req.file.path;
    const output = path.join(os.tmpdir(), crypto.randomUUID() + ".jpg");
    const scale = req.body.scale === "4" ? 4 : 2;

    const args = [
      "-i", input,
      "-frames:v", "1",
      "-vf",
      `scale=iw*${scale}:ih*${scale}:flags=lanczos,unsharp=5:5:0.7:3:3:0.3`,
      "-q:v", "2",
      "-y", output
    ];

    const child = spawn("ffmpeg", args);
    let stderr = "";

    child.stderr.on("data", data => {
      stderr = (stderr + data.toString()).slice(-3000);
    });

    child.on("error", () => {
      fs.promises.unlink(input).catch(() => {});
      return res.status(500).json({ error: "FFmpeg ora bisa mlaku." });
    });

    child.on("close", code => {
      fs.promises.unlink(input).catch(() => {});

      if (code !== 0 || !fs.existsSync(output)) {
        fs.promises.unlink(output).catch(() => {});
        return res.status(500).json({
          error: "Gagal ngolah foto. Priksa file foto."
        });
      }

      res.download(output, "HANIF-FOTO-ULTRA.jpg", () => {
        fs.promises.unlink(output).catch(() => {});
      });
    });
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("HANIF FOTO ULTRA aktif ing port " + PORT);
});
