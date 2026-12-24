import said from '../../../story/voices/pui/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/pui/*.m4a', { eager: true, import: 'default', query: '?url' }) };
