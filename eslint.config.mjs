import js from '@eslint/js';
import globals from 'globals';
import react from '@eslint-react/eslint-plugin';
import reactHooks from 'eslint-plugin-react-hooks';

// The React plugin does not include a duplicate JSX prop rule.
const noDuplicateJsxProps = {
  meta: { type: 'problem', schema: [], messages: { duplicate: 'Duplicate JSX prop {{name}}.' } },
  create(context) {
    return {
      JSXOpeningElement(node) {
        const names = new Set();
        for (const attribute of node.attributes) {
          if (attribute.type !== 'JSXAttribute' || attribute.name.type !== 'JSXIdentifier') {
            continue;
          }
          const name = attribute.name.name;
          if (names.has(name)) {
            context.report({ node: attribute, messageId: 'duplicate', data: { name } });
          }
          names.add(name);
        }
      }
    };
  }
};

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/.expo/**',
      '**/dist/**',
      '**/coverage/**',
      '**/.cache/**',
      '**/drizzle/**'
    ]
  },
  js.configs.recommended,
  {
    files: ['frontend/babel.config.js'],
    languageOptions: {
      ecmaVersion: 2023,
      globals: {
        ...globals.node
      },
      sourceType: 'commonjs'
    }
  },
  {
    files: ['backend/**/*.js', 'backend/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      globals: {
        ...globals.node
      },
      sourceType: 'commonjs'
    }
  },
  {
    files: ['eslint.config.mjs', 'scripts/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2023,
      globals: {
        ...globals.node
      },
      sourceType: 'module'
    }
  },
  {
    files: ['backend/**/*.test.js'],
    languageOptions: {
      globals: {
        ...globals.jest
      }
    }
  },
  {
    files: ['frontend/**/*.js', 'frontend/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      globals: {
        ...globals.es2023,
        ...globals.browser,
        process: 'readonly',
        require: 'readonly'
      },
      parserOptions: {
        ecmaFeatures: {
          jsx: true
        }
      },
      sourceType: 'module'
    },
    plugins: {
      '@eslint-react': react,
      local: { rules: { 'no-duplicate-jsx-props': noDuplicateJsxProps } },
      'react-hooks': reactHooks
    },
    rules: {
      '@eslint-react/no-missing-component-display-name': 'error',
      '@eslint-react/no-missing-key': 'error',
      'local/no-duplicate-jsx-props': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXAttribute[name.name="ref"][value.type="Literal"]',
          message: 'Use a ref object or callback instead of a string ref.'
        },
        {
          selector:
            'CallExpression[callee.object.type="ThisExpression"][callee.property.name="isMounted"]',
          message: 'Avoid the deprecated isMounted method.'
        }
      ],
      '@eslint-react/jsx-no-comment-textnodes': 'error',
      '@eslint-react/dom-no-unsafe-target-blank': 'error',
      '@eslint-react/jsx-no-children-prop': 'error',
      '@eslint-react/dom-no-dangerously-set-innerhtml-with-children': 'error',
      '@eslint-react/no-direct-mutation-state': 'error',
      '@eslint-react/dom-no-find-dom-node': 'error',
      '@eslint-react/dom-no-render-return-value': 'error',
      '@eslint-react/dom-no-unknown-property': 'error',
      '@eslint-react/no-component-will-mount': 'error',
      '@eslint-react/no-component-will-receive-props': 'error',
      '@eslint-react/no-component-will-update': 'error',
      ...reactHooks.configs.recommended.rules,
      'react-hooks/refs': 'off'
    }
  },
  {
    files: ['frontend/**/*.test.js'],
    languageOptions: {
      globals: {
        ...globals.jest,
        ...globals.node
      }
    }
  }
];
