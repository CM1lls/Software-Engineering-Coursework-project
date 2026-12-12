/**
 * @file dialogueDataService.js
 * @description Handles reading and writing dialogue data stored
 * in the application's JSON files.
 *
 * This service separates file-system operations from the
 * conversation logic.
 */


/**
 * Node.js file-system module used to read and write dialogue JSON files.
 * @type {typeof import('fs')}
 */
const fs = require('fs');

/**
 * Node.js path module used to construct platform-independent file paths.
 * @type {typeof import('path')}
 */
const path = require('path');

// ---------------------------------------------------------
// FILE PATHS
// ---------------------------------------------------------

/**
 * Location of the original, manually curated dialogue data.
 *
 * @type {string}
 */
const CORE_DATA_PATH = path.join(
  __dirname,
  '../data/dialogueData.json'
);

/**
 * Location of AI-generated and verified dialogue topics.
 *
 * @type {string}
 */
const AI_DATA_PATH = path.join(
  __dirname,
  '../data/aiGeneratedData.json'
);


// ---------------------------------------------------------
// FILE OPERATIONS
// ---------------------------------------------------------

/**
 * Reads and parses a JSON file.
 *
 * @param {string} filePath - Absolute path to the JSON file.
 * @returns {Object} Parsed JSON data.
 * @throws {Error} If the file cannot be read or parsed.
 */
const readJson = (filePath) => {
  const fileContents = fs.readFileSync(filePath, 'utf-8');

  return JSON.parse(fileContents);
};


/**
 * Writes an object to a JSON file.
 *
 * The file is formatted with two-space indentation
 * for readability.
 *
 * @param {string} filePath - Absolute path to the JSON file.
 * @param {Object} data - Data to save.
 * @returns {void}
 * @throws {Error} If the file cannot be written.
 */
const writeJson = (filePath, data) => {
  fs.writeFileSync(
    filePath,
    JSON.stringify(data, null, 2),
    'utf-8'
  );
};


// ---------------------------------------------------------
// DATA ACCESS FUNCTIONS
// ---------------------------------------------------------

/**
 * Loads the original dialogue database.
 *
 * @returns {Object} Core dialogue data.
 */
const getCoreDialogueData = () => {
  return readJson(CORE_DATA_PATH);
};


/**
 * Loads the AI-generated dialogue database.
 *
 * @returns {Object} AI-generated dialogue data.
 */
const getAiDialogueData = () => {
  return readJson(AI_DATA_PATH);
};


/**
 * Saves changes to the original dialogue database.
 *
 * @param {Object} data - Updated core dialogue data.
 * @returns {void}
 */
const saveCoreDialogueData = (data) => {
  writeJson(CORE_DATA_PATH, data);
};


/**
 * Saves changes to the AI-generated dialogue database.
 *
 * @param {Object} data - Updated AI dialogue data.
 * @returns {void}
 */
const saveAiDialogueData = (data) => {
  writeJson(AI_DATA_PATH, data);
};


/**
 * Adds a newly generated dialogue entry to the AI database.
 *
 * Loads the existing database, appends the supplied topic,
 * saves the updated database, and returns the updated data.
 *
 * @param {Object} topic - Verified dialogue entry to add.
 * @returns {Object} Updated AI dialogue data.
 * @throws {Error} If the database cannot be read, updated, or saved.
 */
const addAiDialogueTopic = (topic) => {
  const aiData = getAiDialogueData();

  aiData.topics.push(topic);

  saveAiDialogueData(aiData);

  return aiData;
};


// ---------------------------------------------------------
// EXPORTS
// ---------------------------------------------------------

module.exports = {
  getCoreDialogueData,
  getAiDialogueData,
  saveCoreDialogueData,
  saveAiDialogueData,
  addAiDialogueTopic,
};
