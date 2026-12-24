import said from '../../../story/voices/put-out-that-light/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/put-out-that-light/*.m4a', { eager: true, import: 'default', query: '?url' }) };
