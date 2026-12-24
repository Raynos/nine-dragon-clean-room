import said from '../../../story/voices/half-a-house/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/half-a-house/*.m4a', { eager: true, import: 'default', query: '?url' }) };
