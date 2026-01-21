const Anthropic = require('@anthropic-ai/sdk');
const { Pinecone } = require('@pinecone-database/pinecone');
const { query } = require('../config/database');
const logger = require('../utils/logger');

class AIService {
  constructor() {
    this.anthropic = null;
    this.pinecone = null;
    this.index = null;
  }

  async initialize() {
    // Get AI settings from database
    const result = await query(`SELECT value FROM settings WHERE key = 'ai'`);
    
    if (result.rows.length === 0) {
      throw new Error('AI settings not configured');
    }

    const aiSettings = result.rows[0].value;

    if (!aiSettings.claude_api_key) {
      throw new Error('Claude API key not configured');
    }

    // Initialize Anthropic client
    this.anthropic = new Anthropic({
      apiKey: aiSettings.claude_api_key,
    });

    // Initialize Pinecone
    if (process.env.PINECONE_API_KEY) {
      this.pinecone = new Pinecone({
        apiKey: process.env.PINECONE_API_KEY,
      });
      
      this.index = this.pinecone.index(process.env.PINECONE_INDEX_NAME);
      logger.info('Pinecone initialized');
    }

    return this;
  }

  async generateEmbedding(text) {
    // For now, we'll use a simple hash-based embedding
    // In production, you should use a proper embedding model
    // You could use OpenAI embeddings or other embedding services
    
    // Placeholder: Generate a simple numeric representation
    const hash = this.simpleHash(text);
    const embedding = new Array(1536).fill(0).map((_, i) => 
      Math.sin(hash + i) * 0.1
    );
    
    return embedding;
  }

  simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash;
  }

  async searchSimilarTestCases(queryText, projectIds, limit = 10) {
    try {
      if (!this.index) {
        logger.warn('Pinecone not initialized, skipping vector search');
        return [];
      }

      const embedding = await this.generateEmbedding(queryText);

      const queryRequest = {
        vector: embedding,
        topK: limit,
        includeMetadata: true,
        filter: projectIds.length > 0 ? {
          project_id: { $in: projectIds }
        } : undefined,
      };

      const results = await this.index.query(queryRequest);

      return results.matches || [];
    } catch (error) {
      logger.error('Vector search error', { error: error.message });
      return [];
    }
  }

  async generateTestCases(context) {
    await this.initialize();

    const {
      businessScenario,
      affectedModules,
      similarTestCases,
      defectHistory,
      projectContext,
    } = context;

    // Build the prompt for Claude
    const prompt = this.buildPrompt({
      businessScenario,
      affectedModules,
      similarTestCases,
      defectHistory,
      projectContext,
    });

    logger.info('Generating test cases with Claude', {
      promptLength: prompt.length,
      affectedModules: affectedModules?.length || 0,
    });

    try {
      const message = await this.anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4000,
        temperature: 0.7,
        messages: [{
          role: 'user',
          content: prompt,
        }],
      });

      const responseText = message.content[0].text;
      
      // Parse the response into structured test cases
      const testCases = this.parseTestCasesFromResponse(responseText);

      logger.info('Test cases generated', { count: testCases.length });

      return testCases;
    } catch (error) {
      logger.error('Claude API error', { error: error.message });
      throw new Error(`Failed to generate test cases: ${error.message}`);
    }
  }

  buildPrompt(context) {
    const {
      businessScenario,
      affectedModules,
      similarTestCases,
      defectHistory,
      projectContext,
    } = context;

    let prompt = `You are an expert QA engineer tasked with generating comprehensive test cases for a software project.

# Business Scenario
${businessScenario.rawText}

# Context Information

## Affected Modules
${affectedModules.map(m => `- ${m.name}`).join('\n')}

`;

    if (similarTestCases && similarTestCases.length > 0) {
      prompt += `## Similar Existing Test Cases (for reference and pattern learning)
${similarTestCases.slice(0, 5).map(tc => `
- Title: ${tc.metadata?.title || 'N/A'}
- Module: ${tc.metadata?.module || 'N/A'}
`).join('\n')}

`;
    }

    if (defectHistory && defectHistory.length > 0) {
      prompt += `## Historical Defects in These Modules
${defectHistory.slice(0, 5).map(d => `
- Type: ${d.defect_type}
- Module: ${d.module}
- Severity: ${d.severity}
- Occurrence Count: ${d.occurrence_count}
`).join('\n')}

`;
    }

    prompt += `
# Task
Generate comprehensive test cases that cover:
1. **Core Test Cases**: Direct testing of the requirements in the business scenario
2. **Impact Test Cases**: Testing of dependent modules and integration points
3. **Edge Cases**: Based on historical defect patterns and unusual scenarios
4. **Compliance Test Cases**: Any regulatory or compliance requirements
5. **Integration Test Cases**: API contracts and integration points

For each test case, provide:
- Title (clear and descriptive)
- Description (what is being tested)
- Preconditions (setup required)
- Steps (numbered list of actions)
- Expected Results (what should happen)
- Priority (High/Medium/Low)
- Type (Functional/Integration/Edge/Compliance)
- Module (which module it belongs to)
- Risk Score (0.0 to 1.0, higher = more critical)
- Source Type (core/impact/edge/compliance/integration)

Format your response as a JSON array of test cases. Each test case should be a JSON object with the above fields.

Example format:
[
  {
    "title": "Verify user can login with valid credentials",
    "description": "Test the login functionality with correct username and password",
    "preconditions": "User account exists in the system",
    "steps": [
      "Navigate to login page",
      "Enter valid username",
      "Enter valid password",
      "Click login button"
    ],
    "expected_results": [
      "User is authenticated successfully",
      "User is redirected to dashboard",
      "Welcome message is displayed"
    ],
    "priority": "High",
    "type": "Functional",
    "module": "Authentication",
    "risk_score": 0.9,
    "source_type": "core"
  }
]

Generate at least 10-15 comprehensive test cases covering all aspects mentioned above.
`;

    return prompt;
  }

  parseTestCasesFromResponse(responseText) {
    try {
      // Try to extract JSON from the response
      const jsonMatch = responseText.match(/\[[\s\S]*\]/);
      
      if (!jsonMatch) {
        logger.error('No JSON array found in response');
        throw new Error('Invalid response format from AI');
      }

      const testCases = JSON.parse(jsonMatch[0]);

      // Validate and clean up test cases
      return testCases.map(tc => ({
        title: tc.title || 'Untitled Test Case',
        description: tc.description || '',
        preconditions: tc.preconditions || '',
        steps: Array.isArray(tc.steps) ? tc.steps : [tc.steps],
        expected_results: Array.isArray(tc.expected_results) ? tc.expected_results : [tc.expected_results],
        priority: tc.priority || 'Medium',
        type: tc.type || 'Functional',
        module: tc.module || 'General',
        risk_score: parseFloat(tc.risk_score) || 0.5,
        source_type: tc.source_type || 'core',
      }));
    } catch (error) {
      logger.error('Failed to parse test cases from response', { error: error.message });
      throw new Error('Failed to parse AI response');
    }
  }

  async storeEmbedding(entityType, entityId, text) {
    try {
      if (!this.index) {
        logger.warn('Pinecone not initialized, skipping embedding storage');
        return;
      }

      const embedding = await this.generateEmbedding(text);
      const pineconeId = `${entityType}_${entityId}`;

      await this.index.upsert([{
        id: pineconeId,
        values: embedding,
        metadata: {
          entity_type: entityType,
          entity_id: entityId,
          text: text.substring(0, 500), // Store first 500 chars for reference
        },
      }]);

      // Store metadata in PostgreSQL
      await query(
        `INSERT INTO vector_embeddings (entity_type, entity_id, pinecone_id, embedding_model)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (entity_type, entity_id) DO UPDATE SET pinecone_id = EXCLUDED.pinecone_id`,
        [entityType, entityId, pineconeId, 'simple-hash-v1']
      );

      logger.info('Embedding stored', { entityType, entityId });
    } catch (error) {
      logger.error('Failed to store embedding', { error: error.message });
    }
  }
}

module.exports = new AIService();
