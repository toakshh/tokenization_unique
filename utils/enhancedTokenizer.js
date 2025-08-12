export class EnhancedTokenizer {
    constructor(vocabTokens = []) {
        this.tokenToId = new Map();
        this.idToToken = new Map();
        this.vocabChanged = false;
        this.originalVocabSize = vocabTokens.length;
        
        // Initialize with provided vocabulary
        this.initializeVocabulary(vocabTokens);
        
        // Special token IDs
        this.padTokenId = this.tokenToId.get("<pad>") || 0;
        this.unkTokenId = this.tokenToId.get("<unk>") || 1;
        this.bosTokenId = this.tokenToId.get("<s>") || 2;
        this.eosTokenId = this.tokenToId.get("</s>") || 3;
    }

    /**
     * Initialize vocabulary from token array
     * @param {Array<string>} vocabTokens - Array of vocabulary tokens
     */
    initializeVocabulary(vocabTokens) {
        vocabTokens.forEach((token, idx) => {
            this.tokenToId.set(token, idx);
            this.idToToken.set(idx, token);
        });
    }

    /**
     * Search for a token and return its ID
     * @param {string} token - Token to search for
     * @returns {number|null} Token ID if found, null if not found
     */
    searchToken(token) {
        const cleanToken = this.cleanToken(token);
        return this.tokenToId.has(cleanToken) ? this.tokenToId.get(cleanToken) : null;
    }

    /**
     * Add a new token to the vocabulary
     * @param {string} token - Token to add
     * @returns {number} The assigned token ID
     */
    addNewToken(token) {
        const cleanToken = this.cleanToken(token);
        
        // Check if token already exists
        if (this.tokenToId.has(cleanToken)) {
            return this.tokenToId.get(cleanToken);
        }
        
        // Assign new ID
        const newId = this.getVocabularySize();
        this.tokenToId.set(cleanToken, newId);
        this.idToToken.set(newId, cleanToken);
        this.vocabChanged = true;
        
        return newId;
    }

    /**
     * Get current vocabulary size
     * @returns {number} Number of tokens in vocabulary
     */
    getVocabularySize() {
        return this.tokenToId.size;
    }

    /**
     * Get updated vocabulary as array
     * @returns {Array<string>} Current vocabulary tokens
     */
    getUpdatedVocabulary() {
        const vocab = new Array(this.getVocabularySize());
        for (const [token, id] of this.tokenToId) {
            vocab[id] = token;
        }
        return vocab;
    }

    /**
     * Check if vocabulary has changed since initialization
     * @returns {boolean} True if vocabulary was modified
     */
    hasVocabularyChanged() {
        return this.vocabChanged;
    }

    /**
     * Reset the vocabulary changed flag
     */
    resetVocabularyChangedFlag() {
        this.vocabChanged = false;
    }

    /**
     * Clean token by removing punctuation and converting to lowercase
     * @param {string} token - Raw token input
     * @returns {string} Cleaned token
     */
    cleanToken(token) {
        return token.toLowerCase().replace(/[.,!?;:"()\[\]{}]/g, '').trim();
    }

    // Existing tokenizer methods for backward compatibility
    
    /**
     * Encode text to token IDs
     * @param {string} text - Text to encode
     * @returns {Array<number>} Array of token IDs
     */
    encode(text) {
        const words = text
            .toLowerCase()
            .split(/\s+/)
            .filter(word => word.length > 0);

        const tokenIds = [];

        for (const word of words) {
            const cleanWord = this.cleanToken(word);
            if (cleanWord.length === 0) continue;
            
            let tokenId = this.searchToken(cleanWord);
            if (tokenId === null) {
                // Auto-add new token to dictionary
                tokenId = this.addNewToken(cleanWord);
            }
            tokenIds.push(tokenId);
        }
        return tokenIds;
    }

    /**
     * Decode token IDs to text
     * @param {Array<number>} tokenIds - Array of token IDs to decode
     * @returns {string} Decoded text
     */
    decode(tokenIds) {
        return tokenIds.map(id => this.idToToken.get(id) || "<unk>").join(" ");
    }

    /**
     * Get token ID for a specific token
     * @param {string} token - Token to look up
     * @returns {number} Token ID or unknown token ID
     */
    getTokenId(token) {
        const tokenId = this.searchToken(token);
        return tokenId !== null ? tokenId : this.unkTokenId;
    }

    /**
     * Get token for a specific ID
     * @param {number} tokenId - Token ID to look up
     * @returns {string} Token or "<unk>"
     */
    getIdToken(tokenId) {
        return this.idToToken.get(tokenId) || "<unk>";
    }

    /**
     * Get statistics about the tokenizer
     * @returns {Object} Statistics object
     */
    getStats() {
        return {
            totalTokens: this.getVocabularySize(),
            originalTokens: this.originalVocabSize,
            addedTokens: this.getVocabularySize() - this.originalVocabSize,
            hasChanged: this.hasVocabularyChanged()
        };
    }
}