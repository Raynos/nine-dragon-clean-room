import said from '../../../story/voices/fung/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/fung/*.m4a', { eager: true, import: 'default', query: '?url' }) };
