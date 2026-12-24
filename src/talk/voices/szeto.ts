import said from '../../../story/voices/szeto/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/szeto/*.m4a', { eager: true, import: 'default', query: '?url' }) };
