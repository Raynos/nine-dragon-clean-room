import said from '../../../story/voices/yiu/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/yiu/*.m4a', { eager: true, import: 'default', query: '?url' }) };
