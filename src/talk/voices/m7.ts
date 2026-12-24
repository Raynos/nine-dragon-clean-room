import said from '../../../story/voices/m7/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m7/*.m4a', { eager: true, import: 'default', query: '?url' }) };
