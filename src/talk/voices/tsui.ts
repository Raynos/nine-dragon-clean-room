import said from '../../../story/voices/tsui/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/tsui/*.m4a', { eager: true, import: 'default', query: '?url' }) };
