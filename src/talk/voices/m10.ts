import said from '../../../story/voices/m10/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m10/*.m4a', { eager: true, import: 'default', query: '?url' }) };
