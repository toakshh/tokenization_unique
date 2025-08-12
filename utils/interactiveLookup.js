import readline from 'readline';

export class InteractiveLookup {
    constructor(tokenizer, persistenceManager) {
        this.tokenizer = tokenizer;
        this.persistenceManager = persistenceManager;
        this.rl = null;
        this.session = {
            searchCount: 0,
            newTokensAdded: 0,
            startTime: new Date(),
            isActive: false
        };
    }

    /**
     * Start the interactive mode session
     */
    async startInteractiveMode() {
        this.session.isActive = true;
        this.session.startTime = new Date();
        
        // Create readline interface
        this.rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        this.displayInstructions();
        await this.interactionLoop();
    }

    /**
     * Display welcome instructions to the user
     */
    displayInstructions() {
        console.log('\n' + '='.repeat(60));
        console.log('🔍 INTERACTIVE VOCABULARY LOOKUP');
        console.log('='.repeat(60));
        console.log('Welcome to the interactive tokenizer!');
        console.log('');
        console.log('Instructions:');
        console.log('• Enter any word, phrase, or sentence to tokenize');
        console.log('• Each word will be processed as a separate token');
        console.log('• Unknown tokens return "unk" and are added to vocabulary');
        console.log('• Type "quit", "exit", or "q" to exit');
        console.log('• Type "stats" to see session statistics');
        console.log('• Type "help" to see these instructions again');
        console.log('');
        console.log('Examples:');
        console.log('  → "hello world" (processes 2 tokens)');
        console.log('  → "The quick brown fox" (processes 4 tokens)');
        console.log('  → "machine learning" (processes 2 tokens)');
        console.log('');
        console.log(`Current vocabulary size: ${this.tokenizer.getVocabularySize()} tokens`);
        console.log('='.repeat(60) + '\n');
    }

    /**
     * Main interaction loop
     */
    async interactionLoop() {
        while (this.session.isActive) {
            try {
                const input = await this.promptUser('Enter text to tokenize (or "quit" to exit): ');
                
                if (this.isExitCommand(input)) {
                    await this.handleExit();
                    break;
                }
                
                if (this.isHelpCommand(input)) {
                    this.displayInstructions();
                    continue;
                }
                
                if (this.isStatsCommand(input)) {
                    this.displayStats();
                    continue;
                }
                
                if (input.trim().length === 0) {
                    console.log('⚠️  Please enter some text to tokenize.\n');
                    continue;
                }
                
                await this.processTokenSearch(input.trim());
                
            } catch (error) {
                console.error('❌ An error occurred:', error.message);
                console.log('Please try again.\n');
            }
        }
    }

    /**
     * Process a token search request
     * @param {string} input - Input text to process (can be single word or sentence)
     */
    async processTokenSearch(input) {
        this.session.searchCount++;
        
        // Break input into individual words/tokens
        const words = input
            .toLowerCase()
            .split(/\s+/)
            .filter(word => word.length > 0)
            .map(word => word.replace(/[.,!?;:"()\[\]{}]/g, '').trim())
            .filter(word => word.length > 0);
        
        if (words.length === 0) {
            console.log('⚠️  No valid tokens found in input.\n');
            return;
        }
        
        console.log(`\n🔍 Processing ${words.length} token(s): [${words.join(', ')}]`);
        console.log('='.repeat(60));
        
        const results = [];
        let totalNewTokens = 0;
        
        // Process each word individually
        for (let i = 0; i < words.length; i++) {
            const word = words[i];
            let tokenId = this.tokenizer.searchToken(word);
            let isNewToken = false;
            
            if (tokenId === null) {
                // Token not found - add it and return "unk" initially
                console.log(`\n${i + 1}. Token "${word}" → "unk" (not found, adding to vocabulary...)`);
                tokenId = this.tokenizer.addNewToken(word);
                isNewToken = true;
                totalNewTokens++;
                this.session.newTokensAdded++;
                console.log(`   ✅ Added with ID: ${tokenId}`);
            } else {
                console.log(`\n${i + 1}. Token "${word}" → Found! ID: ${tokenId}`);
            }
            
            results.push({
                token: word,
                tokenId: tokenId,
                isNewToken: isNewToken
            });
        }
        
        // Save to file if vocabulary changed
        if (this.tokenizer.hasVocabularyChanged()) {
            console.log(`\n💾 Saving ${totalNewTokens} new token(s) to vocabulary file...`);
            const success = await this.persistenceManager.saveVocabulary(
                this.tokenizer.getUpdatedVocabulary()
            );
            
            if (success) {
                this.tokenizer.resetVocabularyChangedFlag();
                console.log('✅ Vocabulary saved successfully!');
            } else {
                console.log('⚠️  Warning: Could not save vocabulary changes');
            }
        }
        
        this.displayBatchResult(input, results);
    }

    /**
     * Display search result to user
     * @param {string} token - The searched token
     * @param {number} tokenId - The token ID
     * @param {boolean} isNewToken - Whether this was a new token
     */
    displayResult(token, tokenId, isNewToken) {
        console.log('\n' + '-'.repeat(40));
        
        if (isNewToken) {
            console.log('📝 RESULT: "unk" (token was unknown)');
            console.log(`✅ Token "${token}" has been added to vocabulary`);
            console.log(`🆔 Assigned Token ID: ${tokenId}`);
            console.log('💾 Vocabulary updated and saved to file');
        } else {
            console.log('✅ RESULT: Token found!');
            console.log(`🔤 Token: "${token}"`);
            console.log(`🆔 Token ID: ${tokenId}`);
        }
        
        console.log('-'.repeat(40) + '\n');
    }

    /**
     * Display batch search results
     * @param {string} originalInput - The original input text
     * @param {Array} results - Array of search results
     */
    displayBatchResult(originalInput, results) {
        console.log('\n' + '='.repeat(60));
        console.log('📋 SUMMARY RESULTS');
        console.log('='.repeat(60));
        console.log(`Original input: "${originalInput}"`);
        console.log(`Tokens processed: ${results.length}`);
        
        const newTokens = results.filter(r => r.isNewToken);
        const foundTokens = results.filter(r => !r.isNewToken);
        
        console.log(`Found tokens: ${foundTokens.length}`);
        console.log(`New tokens added: ${newTokens.length}`);
        
        console.log('\n📊 Token IDs:');
        const tokenIds = results.map(r => r.tokenId);
        console.log(`[${tokenIds.join(', ')}]`);
        
        console.log('\n🔤 Token mapping:');
        results.forEach((result, index) => {
            const status = result.isNewToken ? '(NEW)' : '(FOUND)';
            console.log(`  ${index + 1}. "${result.token}" → ID: ${result.tokenId} ${status}`);
        });
        
        console.log('='.repeat(60) + '\n');
    }

    /**
     * Display session statistics
     */
    displayStats() {
        const tokenizerStats = this.tokenizer.getStats();
        const sessionDuration = Math.round((new Date() - this.session.startTime) / 1000);
        
        console.log('\n' + '📊 SESSION STATISTICS'.padStart(30));
        console.log('='.repeat(40));
        console.log(`⏱️  Session Duration: ${sessionDuration} seconds`);
        console.log(`🔍 Searches Performed: ${this.session.searchCount}`);
        console.log(`➕ New Tokens Added: ${this.session.newTokensAdded}`);
        console.log(`📚 Total Vocabulary Size: ${tokenizerStats.totalTokens}`);
        console.log(`📖 Original Vocabulary: ${tokenizerStats.originalTokens}`);
        console.log(`🆕 Added This Session: ${tokenizerStats.addedTokens}`);
        console.log('='.repeat(40) + '\n');
    }

    /**
     * Prompt user for input
     * @param {string} message - Prompt message
     * @returns {Promise<string>} User input
     */
    async promptUser(message) {
        return new Promise((resolve) => {
            this.rl.question(message, (answer) => {
                resolve(answer);
            });
        });
    }

    /**
     * Check if input is an exit command
     * @param {string} input - User input
     * @returns {boolean} True if exit command
     */
    isExitCommand(input) {
        const exitCommands = ['quit', 'exit', 'q', 'bye', 'stop'];
        return exitCommands.includes(input.toLowerCase().trim());
    }

    /**
     * Check if input is a help command
     * @param {string} input - User input
     * @returns {boolean} True if help command
     */
    isHelpCommand(input) {
        const helpCommands = ['help', 'h', '?'];
        return helpCommands.includes(input.toLowerCase().trim());
    }

    /**
     * Check if input is a stats command
     * @param {string} input - User input
     * @returns {boolean} True if stats command
     */
    isStatsCommand(input) {
        const statsCommands = ['stats', 'statistics', 'info'];
        return statsCommands.includes(input.toLowerCase().trim());
    }

    /**
     * Handle graceful exit
     */
    async handleExit() {
        this.session.isActive = false;
        
        console.log('\n' + '👋 GOODBYE!'.padStart(20));
        console.log('='.repeat(40));
        
        // Display final statistics
        this.displayStats();
        
        // Save any pending changes
        if (this.tokenizer.hasVocabularyChanged()) {
            console.log('💾 Saving final vocabulary changes...');
            const success = await this.persistenceManager.saveVocabulary(
                this.tokenizer.getUpdatedVocabulary()
            );
            
            if (success) {
                console.log('✅ Vocabulary saved successfully!');
            } else {
                console.log('⚠️  Warning: Could not save vocabulary changes');
            }
        }
        
        console.log('Thank you for using the interactive tokenizer!');
        console.log('='.repeat(40) + '\n');
        
        // Close readline interface
        if (this.rl) {
            this.rl.close();
        }
    }
}