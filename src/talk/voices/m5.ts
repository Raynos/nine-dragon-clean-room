import said from '../../../story/voices/m5/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m5/*.m4a', { eager: true, import: 'default', query: '?url' }) };
