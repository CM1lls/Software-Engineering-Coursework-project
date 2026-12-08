/**
 * @file dialogueDataService.js
 * @description Handles reading, combining and writing dialogue
 * data stored across four separate JSON files.
 *
 * Trigger phrases and responses are linked using topic IDs.
 */

const fs = require('fs');
const path = require('path');


// ---------------------------------------------------------
// FILE PATHS
// ---------------------------------------------------------

const CORE_TRIGGERS_PATH = path.join(
  __dirname, '../data/dialogueTriggers.json'
);

const CORE_RESPONSES_PATH = path.join(
  __dirname, '../data/dialogueResponses.json'
);

const AI_TRIGGERS_PATH = path.join(
  __dirname, '../data/aiGeneratedTriggers.json'
);

const AI_RESPONSES_PATH = path.join(
  __dirname, '../data/aiGeneratedResponses.json'
);


// ---------------------------------------------------------
// FILE OPERATIONS
// ---------------------------------------------------------

/**
 * Reads and parses a JSON file.
 *
 * @param {string} filePath - Path to the JSON file.
 * @returns {Object} Parsed JSON data.
 */
const readJson = (filePath) => {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
};


/**
 * Writes data to a JSON file.
 *
 * @param {string} filePath - Path to the JSON file.
 * @param {Object} data - Data to save.
 */
const writeJson = (filePath, data) => {
  fs.writeFileSync(
    filePath,
    JSON.stringify(data, null, 2),
    'utf-8'
  );
};


// ---------------------------------------------------------
// DATA COMBINATION
// ---------------------------------------------------------

/**
 * Combines trigger and response records using their shared IDs.
 *
 * @param {Object} triggerData - Data containing triggers.
 * @param {Object} responseData - Data containing responses.
 * @returns {Array<Object>} Combined dialogue topics.
 */
const combineTopics = (triggerData, responseData) => {
  if (
    !Array.isArray(triggerData.topics) ||
    !Array.isArray(responseData.topics)
  ) {
    throw new Error('Dialogue data has an invalid structure.');
  }

  return triggerData.topics.map((triggerTopic) => {
    const responseTopic = responseData.topics.find(
      (topic) => topic.id === triggerTopic.id
    );

    if (!responseTopic) {
      throw new Error(
        `Missing response for dialogue topic: ${triggerTopic.id}`
      );
    }

    return {
      ...responseTopic,
      ...triggerTopic,
    };
  });
};


// ---------------------------------------------------------
// DATA ACCESS FUNCTIONS
// ---------------------------------------------------------

/**
 * Loads the core dialogue database.
 *
 * @returns {Object} Combined core dialogue data.
 */
const getCoreDialogueData = () => {
  const triggerData = readJson(CORE_TRIGGERS_PATH);
  const responseData = readJson(CORE_RESPONSES_PATH);

  return {
    topics: combineTopics(triggerData, responseData),
    fallback: responseData.fallback,
  };
};


/**
 * Loads the AI-generated dialogue database.
 *
 * @returns {Object} Combined AI dialogue data.
 */
const getAiDialogueData = () => {
  const triggerData = readJson(AI_TRIGGERS_PATH);
  const responseData = readJson(AI_RESPONSES_PATH);

  return {
    topics: combineTopics(triggerData, responseData),
  };
};


/**
 * Saves updated core dialogue triggers.
 *
 * @param {Object} data - Combined core dialogue data.
 */
const saveCoreDialogueData = (data) => {
  writeJson(CORE_TRIGGERS_PATH, {
    topics: data.topics.map(({ id, triggers }) => ({
      id,
      triggers,
    })),
  });
};


/**
 * Adds a newly generated dialogue topic to the AI database.
 *
 * @param {Object} topic - Verified dialogue topic.
 * @returns {Object} Updated AI dialogue data.
 */
const addAiDialogueTopic = (topic) => {
  const triggerData = readJson(AI_TRIGGERS_PATH);
  const responseData = readJson(AI_RESPONSES_PATH);

  // Prevent duplicate topic IDs.
  if (triggerData.topics.some((entry) => entry.id === topic.id)) {
    throw new Error(`AI dialogue topic already exists: ${topic.id}`);
  }

  // Separate triggers from response information.
  const { id, triggers, ...responseFields } = topic;

  triggerData.topics.push({ id, triggers });
  responseData.topics.push({ id, ...responseFields });

  // Save each part to its respective file.
  writeJson(AI_TRIGGERS_PATH, triggerData);
  writeJson(AI_RESPONSES_PATH, responseData);

  return {
    topics: combineTopics(triggerData, responseData),
  };
};


// ---------------------------------------------------------
// EXPORTS
// ---------------------------------------------------------

module.exports = {
  getCoreDialogueData,
  getAiDialogueData,
  saveCoreDialogueData,
  addAiDialogueTopic,
};
