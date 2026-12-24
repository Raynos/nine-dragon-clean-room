import said from '../../../story/voices/four-families-one-grandmother/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/four-families-one-grandmother/*.m4a', { eager: true, import: 'default', query: '?url' }) };
