import { VOCAB_TOKENS } from "./utils/tokenDict.js";
import { EnhancedTokenizer } from "./utils/enhancedTokenizer.js";
import { VocabularyPersistence } from "./utils/vocabPersistence.js";
import { InteractiveLookup } from "./utils/interactiveLookup.js";

// Legacy tokenizer function for backward compatibility
function createTokenizer(vocabTokens = VOCAB_TOKENS) {
    const tokenToId = new Map();
    const idToToken = new Map();

    vocabTokens.forEach((token, idx) => {
        tokenToId.set(token, idx);
        idToToken.set(idx, token);
    });

    const padTokenId = tokenToId.get("<pad>") || 0;
    const unkTokenId = tokenToId.get("<unk>") || 1;
    const bosTokenId = tokenToId.get("<s>") || 2;
    const eosTokenId = tokenToId.get("</s>") || 3;

    const encode = (text) => {
        const words = text
            .toLowerCase()
            .split(/\s+/)
            .filter(word => word.length > 0);

        const tokenIds = [];
        let totalDictSize = vocabTokens.length;

        for (const word of words) {
            const cleanWord = word.replace(/[.,!?;:"()\[\]{}]/g, '');
            if (tokenToId.has(cleanWord)) {
                tokenIds.push(tokenToId.get(cleanWord));
            } else {
                // Auto-add new token to dictionary
                tokenToId.set(cleanWord, totalDictSize);
                idToToken.set(totalDictSize, cleanWord);
                tokenIds.push(totalDictSize);
                totalDictSize++;
            }
        }
        return tokenIds;
    };

    const decode = (tokenIds) =>
        tokenIds.map(id => idToToken.get(id) || "<unk>").join(" ");

    const getTokenId = (token) => tokenToId.get(token) || unkTokenId;
    const getIdToken = (tokenId) => idToToken.get(tokenId) || "<unk>";

    return {
        encode,
        decode,
        getTokenId,
        getIdToken,
        padTokenId,
        unkTokenId,
        bosTokenId,
        eosTokenId
    };
}

// Create legacy tokenizer for backward compatibility
const tokenizer = createTokenizer();

// Helper wrappers for backward compatibility
const encodeText = (text) => tokenizer.encode(text);
const decodeIds = (ids) => tokenizer.decode(ids);

// Export legacy API
export {
    encodeText,
    decodeIds,
    tokenizer,
    createTokenizer
};


async function runInteractiveMode() {
    try {
        console.log('🚀 Starting Interactive Vocabulary Lookup...\n');

        // Initialize components
        const persistenceManager = new VocabularyPersistence();
        const vocabulary = await persistenceManager.loadVocabulary();
        const enhancedTokenizer = new EnhancedTokenizer(vocabulary);
        const interactiveLookup = new InteractiveLookup(enhancedTokenizer, persistenceManager);

        // Start interactive session
        await interactiveLookup.startInteractiveMode();

    } catch (error) {
        console.error('❌ Failed to start interactive mode:', error.message);
        console.log('Falling back to programmatic mode...\n');
        runProgrammaticMode();
    }
}

/**
 * Run the application in programmatic mode (original behavior)
 */
function runProgrammaticMode() {
    console.log('📝 Running in programmatic mode...\n');

    const to_encode = encodeText("hello world isbatrol");
    const to_decode = decodeIds(to_encode);
    const findtoken = tokenizer.getTokenId("hello");

    console.log('Encoded:', to_encode);
    console.log('Decoded:', to_decode);
    console.log('Token ID for "hello":', findtoken);
}

/**
 * Main application entry point
 */
async function main() {
    const args = process.argv.slice(2);

    // Check for command line arguments
    if (args.includes('--interactive') || args.includes('-i')) {
        await runInteractiveMode();
    } else if (args.includes('--programmatic') || args.includes('-p')) {
        runProgrammaticMode();
    } else {
        // Default to interactive mode
        await runInteractiveMode();
    }
}

// Run main function - always execute when this file is loaded
main().catch(error => {
    console.error('❌ Application error:', error.message);
    process.exit(1);
});