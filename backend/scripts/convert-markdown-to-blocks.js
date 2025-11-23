#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Convert Markdown string to Strapi Blocks format
 * @param {string} markdown - The markdown content to convert
 * @returns {Array} - Array of Strapi Block objects
 */
function markdownToBlocks(markdown) {
  const blocks = [];
  const lines = markdown.split('\n');

  let currentParagraph = [];
  let currentListItems = [];
  let currentListFormat = null;

  const flushParagraph = () => {
    if (currentParagraph.length > 0) {
      blocks.push({
        type: 'paragraph',
        children: [{ type: 'text', text: currentParagraph.join(' ') }]
      });
      currentParagraph = [];
    }
  };

  const flushList = () => {
    if (currentListItems.length > 0) {
      blocks.push({
        type: 'list',
        format: currentListFormat,
        children: currentListItems
      });
      currentListItems = [];
      currentListFormat = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmedLine = line.trim();

    // Skip empty lines
    if (!trimmedLine) {
      flushParagraph();
      flushList();
      continue;
    }

    // Heading
    if (trimmedLine.startsWith('#')) {
      flushParagraph();
      flushList();

      const level = trimmedLine.match(/^#+/)[0].length;
      const text = trimmedLine.replace(/^#+\s*/, '');
      blocks.push({
        type: 'heading',
        level: Math.min(level, 6),
        children: [{ type: 'text', text }]
      });
      continue;
    }

    // Unordered list
    if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ') || trimmedLine.startsWith('• ')) {
      flushParagraph();

      if (currentListFormat !== 'unordered') {
        flushList();
        currentListFormat = 'unordered';
      }

      const text = trimmedLine.replace(/^[-*•]\s*/, '');
      currentListItems.push({
        type: 'list-item',
        children: [{ type: 'text', text }]
      });
      continue;
    }

    // Ordered list
    if (trimmedLine.match(/^\d+\.\s/)) {
      flushParagraph();

      if (currentListFormat !== 'ordered') {
        flushList();
        currentListFormat = 'ordered';
      }

      const text = trimmedLine.replace(/^\d+\.\s*/, '');
      currentListItems.push({
        type: 'list-item',
        children: [{ type: 'text', text }]
      });
      continue;
    }

    // Quote
    if (trimmedLine.startsWith('>')) {
      flushParagraph();
      flushList();

      const text = trimmedLine.replace(/^>\s*/, '');
      blocks.push({
        type: 'quote',
        children: [{ type: 'text', text }]
      });
      continue;
    }

    // Code block
    if (trimmedLine.startsWith('```')) {
      flushParagraph();
      flushList();

      const language = trimmedLine.replace('```', '').trim();
      const codeLines = [];
      i++; // Move to next line

      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }

      blocks.push({
        type: 'code',
        language: language || 'plaintext',
        children: [{ type: 'text', text: codeLines.join('\n') }]
      });
      continue;
    }

    // Regular text - accumulate into paragraph
    flushList();
    currentParagraph.push(trimmedLine);
  }

  // Flush remaining content
  flushParagraph();
  flushList();

  return blocks;
}

/**
 * Main function to convert markdown file to blocks
 */
function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.error('Usage: node convert-markdown-to-blocks.js <markdown-file> [output-file]');
    console.error('');
    console.error('Examples:');
    console.error('  node convert-markdown-to-blocks.js article.md');
    console.error('  node convert-markdown-to-blocks.js article.md output.json');
    console.error('');
    console.error('If output-file is not provided, the result will be printed to stdout.');
    process.exit(1);
  }

  const inputFile = args[0];
  const outputFile = args[1];

  // Check if input file exists
  if (!fs.existsSync(inputFile)) {
    console.error(`Error: File not found: ${inputFile}`);
    process.exit(1);
  }

  try {
    // Read the markdown file
    const markdown = fs.readFileSync(inputFile, 'utf8');

    // Convert to blocks
    const blocks = markdownToBlocks(markdown);

    // Format as JSON
    const json = JSON.stringify(blocks, null, 2);

    if (outputFile) {
      // Write to output file
      fs.writeFileSync(outputFile, json, 'utf8');
      console.log(`✓ Successfully converted ${inputFile} to Strapi Blocks format`);
      console.log(`✓ Output written to: ${outputFile}`);
      console.log(`✓ Total blocks: ${blocks.length}`);
    } else {
      // Print to stdout
      console.log(json);
    }

    process.exit(0);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
}

// Run the script
main();
