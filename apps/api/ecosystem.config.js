module.exports = {
  apps: [{
    name:    'cona-api',
    script:  'dist/index.js',
    instances: 1,
    exec_mode: 'fork',
    env_production: {
      NODE_ENV: 'production',
    },
    log_file:        '../../logs/api-combined.log',
    out_file:        '../../logs/api-out.log',
    error_file:      '../../logs/api-err.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss',
    max_size:        '50M',
    retain:          10,
    merge_logs:      true,
    watch:           false,
    kill_timeout:    5000,
  }],
};
