import said from '../../../story/voices/fok/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/fok/*.m4a', { eager: true, import: 'default', query: '?url' }) };
