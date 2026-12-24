import said from '../../../story/voices/givers/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/givers/*.m4a', { eager: true, import: 'default', query: '?url' }) };
