import said from '../../../story/voices/m13/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m13/*.m4a', { eager: true, import: 'default', query: '?url' }) };
