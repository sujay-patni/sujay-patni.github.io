import notionData from "../../public/notion-data.json";

/** The owner's name in lowercase parts, for shell prompts such as "name@portfolio". */
export const nameParts = notionData.personal.name.toLowerCase().split(" ");
export const shellPrompt = `${nameParts[0]}@portfolio:~`;
