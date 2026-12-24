import said from '../../../story/voices/m19/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m19/*.m4a', { eager: true, import: 'default', query: '?url' }) };
