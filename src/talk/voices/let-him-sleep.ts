import said from '../../../story/voices/let-him-sleep/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/let-him-sleep/*.m4a', { eager: true, import: 'default', query: '?url' }) };
