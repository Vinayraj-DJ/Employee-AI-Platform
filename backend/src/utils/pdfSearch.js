
export const findRelevantPDFContent = (documentText, question) => {
  if (!documentText || !question) {
    return "";
  }

  // Split the complete PDF text into smaller chunks
  const chunkSize = 2500;
  const overlap = 300;
  const chunks = [];

  for (
    let i = 0;
    i < documentText.length;
    i += chunkSize - overlap
  ) {
    chunks.push(documentText.slice(i, i + chunkSize));
  }

  // Convert question into searchable keywords
  const stopWords = [
    "what", "when", "where", "who", "how",
    "is", "are", "the", "a", "an", "of",
    "in", "on", "for", "to", "and", "give",
    "me", "please", "tell", "about"
  ];

  const keywords = question
    .toLowerCase()
    .match(/[a-z0-9]+/g)
    ?.filter((word) => !stopWords.includes(word)) || [];

  // Give each chunk a relevance score
  const scoredChunks = chunks.map((chunk) => {
    const content = chunk.toLowerCase();

    const score = keywords.reduce((total, keyword) => {
      return total + (content.includes(keyword) ? 1 : 0);
    }, 0);

    return { chunk, score };
  });

  // Select the four most relevant chunks
  return scoredChunks
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((item) => item.chunk)
    .join("\n\n");
};
