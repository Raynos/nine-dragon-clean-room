import said from '../../../story/voices/the-goddess-wants-duck/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/the-goddess-wants-duck/*.m4a', { eager: true, import: 'default', query: '?url' }) };
