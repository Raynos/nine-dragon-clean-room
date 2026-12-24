import said from '../../../story/voices/m2/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m2/*.m4a', { eager: true, import: 'default', query: '?url' }) };
