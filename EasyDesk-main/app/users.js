const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

let memoryUsers = null;

function getDataDirectory() {
  return process.env.EASYDESK_DATA_DIR || path.join(os.homedir(), ".easydesk");
}

function getUsersFilePath() {
  return path.join(getDataDirectory(), "users.json");
}

async function inicializarUtilizadores() {
  const dataDir = getDataDirectory();
  const filePath = getUsersFilePath();

  try {
    await fs.mkdir(dataDir, { recursive: true });
  } catch (erro) {
    console.error("Não foi possível criar a pasta de dados de utilizadores:", erro.message);
  }

  try {
    const conteudo = await fs.readFile(filePath, "utf8");
    memoryUsers = JSON.parse(conteudo);
  } catch (erro) {
    if (erro.code === "ENOENT") {
      const utilizadoresPadrao = { admin: "admin" };
      try {
        await fs.writeFile(filePath, JSON.stringify(utilizadoresPadrao, null, 2), "utf8");
        memoryUsers = utilizadoresPadrao;
      } catch (erroEscrita) {
        console.error("Não foi possível criar o ficheiro de utilizadores por omissão:", erroEscrita.message);
        memoryUsers = utilizadoresPadrao;
      }
    } else {
      console.error("Não foi possível ler o ficheiro de utilizadores:", erro.message);
      memoryUsers = { admin: "admin" };
    }
  }

  return memoryUsers;
}

async function carregarUtilizadores() {
  const filePath = getUsersFilePath();
  try {
    const conteudo = await fs.readFile(filePath, "utf8");
    memoryUsers = JSON.parse(conteudo);
  } catch (erro) {
    if (!memoryUsers) {
      await inicializarUtilizadores();
    }
  }
  return memoryUsers || {};
}

async function validarUtilizador(username, password) {
  if (!username || typeof username !== "string") return false;
  if (password === undefined || password === null) return false;

  const utilizadores = memoryUsers || (await carregarUtilizadores());
  const senhaGuardada = utilizadores[username];

  if (senhaGuardada === undefined) {
    return false;
  }

  if (typeof senhaGuardada === "string") {
    return senhaGuardada === password;
  }

  if (typeof senhaGuardada === "object" && senhaGuardada !== null) {
    return senhaGuardada.password === password;
  }

  return false;
}

module.exports = {
  inicializarUtilizadores,
  carregarUtilizadores,
  validarUtilizador,
  initUsers: inicializarUtilizadores,
  validateUser: validarUtilizador,
  validateCredentials: validarUtilizador
};
